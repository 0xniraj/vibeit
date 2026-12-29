import { Link } from 'react-router';
import { PARODY_LABEL } from '../data/authors.js';
import { parseSavedKey, quoteHref, VERSION_LABELS } from '../lib/quotes.js';
import { useQuoteState } from '../hooks/useQuoteState.js';
import AppShell from '../components/AppShell.jsx';

export default function SavedPage() {
  const { savedKeys, toggleSaved } = useQuoteState();

  const items = savedKeys
    .map((key) => parseSavedKey(key))
    .filter(Boolean);

  return (
    <AppShell title="Saved">
      <div className="mx-auto flex w-full max-w-[820px] flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="headline text-[22px] text-[var(--ink)] sm:text-[24px]">
            Saved quotes
          </h1>
          <span aria-hidden="true" className="hidden h-px flex-1 bg-[var(--edge)] sm:block" />
          <span className="label font-mono tabular-nums whitespace-nowrap">
            {items.length} saved
          </span>
        </div>

        {items.length === 0 ? (
          <div className="card-flat stripes flex flex-col items-start gap-4 border-dashed border-[var(--edge-strong)] p-6 sm:p-8">
            <h2 className="headline text-[20px] text-[var(--ink)]">Nothing saved yet</h2>
            <p className="m-0 max-w-[46ch] text-[14px] leading-[1.5] text-[var(--ink-2)]">
              Tap Save on any original, honest, or funny quote to keep it here in this browser.
            </p>
            <Link to="/authors" className="btn btn-primary min-h-[44px]">
              Browse authors
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {items.map(({ quoteId, version, entry }) => {
              const isParody = version !== 'original';
              const label = isParody
                ? `${PARODY_LABEL(entry.author.name)} · ${VERSION_LABELS[version]}`
                : 'Original';

              return (
                <article
                  key={`${quoteId}:${version}`}
                  className="card flex flex-col gap-4 p-5 sm:p-6"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={entry.author.portrait}
                      alt=""
                      aria-hidden="true"
                      className="h-9 w-9 shrink-0 rounded-[6px] border border-[var(--edge)] bg-[#b8b2a7] object-cover object-top"
                    />
                    <div className="min-w-0">
                      <p className="m-0 text-[14px] font-bold leading-tight text-[var(--ink)]">
                        {entry.author.name}
                      </p>
                      <p className="m-0 mt-0.5 text-[12px] text-[var(--ink-3)]">
                        {label}
                      </p>
                    </div>
                  </div>

                  <blockquote className="m-0 text-[16px] font-medium leading-[1.5] text-[var(--ink)] [overflow-wrap:anywhere] sm:text-[17px]">
                    {entry.quote[version]}
                  </blockquote>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--line-soft)] pt-3">
                    <button
                      type="button"
                      onClick={() => toggleSaved(quoteId, version)}
                      className="btn btn-secondary min-h-[44px] px-4"
                    >
                      Remove
                    </button>
                    <Link
                      to={quoteHref(entry.authorId, entry.quoteIndex, version)}
                      className="btn btn-primary min-h-[44px] px-4"
                    >
                      Open
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
