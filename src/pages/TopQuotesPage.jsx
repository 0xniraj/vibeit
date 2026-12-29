import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase.js';
import { ALL_QUOTES, quoteHref, VALID_VERSIONS, VERSION_LABELS } from '../lib/quotes.js';
import AppShell from '../components/AppShell.jsx';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'original', label: 'Original' },
  { id: 'honest', label: 'Honest' },
  { id: 'funny', label: 'Funny' },
];

const BASE_ROWS = ALL_QUOTES.flatMap((entry, quoteOrder) =>
  VALID_VERSIONS.map((version, versionOrder) => ({
    id: `${entry.quoteId}:${version}`,
    quoteId: entry.quoteId,
    authorId: entry.authorId,
    author: entry.author,
    quoteIndex: entry.quoteIndex,
    version,
    text: entry.quote[version],
    order: quoteOrder * VALID_VERSIONS.length + versionOrder,
  }))
);

function badgeLabel(version) {
  return version === 'original' ? 'Original' : `Parody · ${VERSION_LABELS[version]}`;
}

export default function TopQuotesPage() {
  const [filter, setFilter] = useState('all');
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(isSupabaseConfigured && Boolean(supabase));
  const [error, setError] = useState(supabaseConfigError ?? '');

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    async function loadTotals() {
      setLoading(true);
      setError('');
      try {
        const { data, error: rpcError } = await supabase.rpc('get_quote_vote_totals');
        if (rpcError) throw rpcError;
        if (cancelled) return;

        const next = {};
        for (const row of data ?? []) {
          const key = `${row.quote_id}:${row.version}`;
          next[key] = {
            upvotes: Number(row.upvotes) || 0,
            downvotes: Number(row.downvotes) || 0,
          };
        }
        setTotals(next);
      } catch (err) {
        if (cancelled) return;
        if (err?.code === 'PGRST202' || err?.code === '42P01') {
          setError('Voting database table is missing. Run 001_quote_votes.sql in Supabase SQL Editor.');
        } else {
          setError('Could not load vote rankings right now.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTotals();
    return () => {
      cancelled = true;
    };
  }, []);

  const { rows, totalVotes } = useMemo(() => {
    let sumVotes = 0;
    const enriched = BASE_ROWS.map((row) => {
      const counts = totals[row.id] ?? { upvotes: 0, downvotes: 0 };
      const upvotes = counts.upvotes;
      const downvotes = counts.downvotes;
      sumVotes += upvotes + downvotes;
      return {
        ...row,
        upvotes,
        downvotes,
        net: upvotes - downvotes,
      };
    });

    const filtered =
      filter === 'all' ? enriched : enriched.filter((row) => row.version === filter);

    filtered.sort((a, b) => {
      if (b.net !== a.net) return b.net - a.net;
      if (b.upvotes !== a.upvotes) return b.upvotes - a.upvotes;
      return a.order - b.order;
    });

    return { rows: filtered, totalVotes: sumVotes };
  }, [totals, filter]);

  return (
    <AppShell title="Top quotes">
      <div className="mx-auto flex w-full max-w-[920px] flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="headline text-[22px] text-[var(--ink)] sm:text-[24px]">
            Top quotes
          </h1>
          <span aria-hidden="true" className="hidden h-px flex-1 bg-[var(--edge)] sm:block" />
          <span className="label font-mono tabular-nums whitespace-nowrap">
            {rows.length} ranked
          </span>
        </div>

        <div role="group" aria-label="Filter quote versions" className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.id)}
                className={`chip cursor-pointer px-3.5 ${active ? 'chip-on' : ''}`.trim()}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {error && (
          <p
            role="alert"
            className="m-0 rounded-[var(--r)] border border-[var(--edge-strong)] bg-[var(--surface-2)] px-4 py-3 text-[13px] font-medium text-[var(--ink)]"
          >
            {error}
          </p>
        )}

        {!error && !isSupabaseConfigured && (
          <p className="m-0 rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface-2)] px-4 py-3 text-[13px] text-[var(--ink-2)]">
            Voting isn&apos;t connected yet &mdash; add Supabase keys to .env.local to rank live votes.
          </p>
        )}

        {!error && isSupabaseConfigured && !loading && totalVotes === 0 && (
          <p className="m-0 rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface-2)] px-4 py-3 text-[13px] text-[var(--ink-2)]">
            No votes yet &mdash; open any quote and cast the first vote.
          </p>
        )}

        {loading && (
          <p role="status" className="m-0 text-[13px] text-[var(--ink-3)]">
            Loading live rankings&hellip;
          </p>
        )}

        <ol className="card m-0 list-none divide-y divide-[var(--line-soft)] overflow-hidden p-0">
          {rows.map((row, idx) => (
            <li key={row.id}>
              <Link
                to={quoteHref(row.authorId, row.quoteIndex, row.version)}
                className="flex min-h-[44px] flex-wrap items-start gap-3 px-4 py-3.5 text-left text-[var(--ink)] no-underline transition-colors hover:bg-[var(--hover)] sm:flex-nowrap sm:items-center sm:gap-4 sm:px-5"
              >
                <span className="w-7 shrink-0 font-mono text-[16px] font-black leading-tight text-[var(--ink-3)] tabular-nums sm:w-8 sm:text-[18px]">
                  {String(idx + 1).padStart(2, '0')}
                </span>

                <img
                  src={row.author.portrait}
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-8 shrink-0 rounded-[6px] border border-[var(--edge)] bg-[#b8b2a7] object-cover object-top"
                />

                <div className="min-w-0 flex-1 basis-[180px]">
                  <p className="m-0 line-clamp-2 text-[14px] font-medium leading-[1.4] text-[var(--ink)] [overflow-wrap:anywhere]">
                    {row.text}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[var(--ink-3)]">
                    <span className="font-semibold text-[var(--ink-2)]">{row.author.name}</span>
                    <span className="rounded-[4px] border border-[var(--edge)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--ink-2)]">
                      {badgeLabel(row.version)}
                    </span>
                  </div>
                </div>

                <div className="ms-auto flex shrink-0 items-center gap-2 font-mono text-[12px] tabular-nums">
                  <span className="text-[var(--ink-3)]">+{row.upvotes}</span>
                  <span className="text-[var(--ink-3)]">&minus;{row.downvotes}</span>
                  <span
                    className={`inline-flex min-w-[40px] items-center justify-center rounded-[var(--r-sm)] border px-2 py-1 font-bold ${
                      row.net > 0
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink)]'
                    }`}
                  >
                    {row.net > 0 ? `+${row.net}` : row.net}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>

        <div>
          <Link to="/authors" className="btn btn-secondary min-h-[44px]">
            &larr; Authors
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
