import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { AUTHORS } from '../data/authors.js';
import AppShell from '../components/AppShell.jsx';
import AuthorPortrait from '../components/AuthorPortrait.jsx';

export default function AuthorsScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const mood = searchParams.get('mood') === 'demotivate' ? 'demotivate' : 'motivate';

  const cardRefs = useRef({});
  const navTimerRef = useRef(null);
  const [selectingId, setSelectingId] = useState(null);

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
        navTimerRef.current = null;
      }
    };
  }, []);

  function handleAuthorClick(e, author) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    e.preventDefault();
    if (selectingId !== null) {
      return;
    }

    const rawRect = cardRefs.current[author.id]?.getBoundingClientRect();
    const rect = rawRect
      ? {
          left: rawRect.left,
          top: rawRect.top,
          width: rawRect.width,
          height: rawRect.height,
        }
      : null;

    setSelectingId(author.id);
    navTimerRef.current = window.setTimeout(() => {
      navTimerRef.current = null;
      navigate(`/authors/${author.id}?mood=${mood}`, {
        state: rect ? { fromRect: rect, fromAuthorId: author.id } : undefined,
      });
    }, 200);
  }

  return (
    <AppShell mood={mood} title="Authors">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="headline text-[22px] text-[var(--ink)] sm:text-[24px]">
            Choose an author
          </h1>
          <span className="label font-mono tabular-nums whitespace-nowrap">
            {String(AUTHORS.length).padStart(2, '0')} thinkers
          </span>
          <span aria-hidden="true" className="hidden h-px flex-1 bg-[var(--edge)] sm:block" />
          <div
            role="group"
            aria-label="Mood"
            className="inline-flex items-center gap-1 rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface-2)] p-1 sm:ms-auto"
          >
            <button
              type="button"
              aria-pressed={mood === 'motivate'}
              disabled={selectingId !== null}
              onClick={() => setSearchParams({ mood: 'motivate' })}
              className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-3.5 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                mood === 'motivate'
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              Motivate
            </button>
            <button
              type="button"
              aria-pressed={mood === 'demotivate'}
              disabled={selectingId !== null}
              onClick={() => setSearchParams({ mood: 'demotivate' })}
              className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-3.5 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                mood === 'demotivate'
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              Demotivate
            </button>
          </div>
        </div>

        <section
          aria-label="Authors"
          className="rounded-[var(--r-lg)] border border-[var(--edge)] bg-[var(--surface-2)] p-3 sm:p-4 lg:p-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-4 lg:gap-6">
            {AUTHORS.map((author, index) => {
              const isExiting = selectingId !== null && selectingId !== author.id;
              return (
                <Link
                  key={author.id}
                  ref={(el) => {
                    cardRefs.current[author.id] = el;
                  }}
                  to={`/authors/${author.id}?mood=${mood}`}
                  onClick={(e) => handleAuthorClick(e, author)}
                  aria-label={`${author.name}, ${author.shortRole}, ${author.era}`}
                  className={`author-exit-idle block min-w-0 rounded-[var(--r-lg)] text-[var(--ink)] no-underline focus-visible:outline-[3px] focus-visible:outline-offset-2 ${
                    isExiting ? 'author-exiting' : ''
                  }`.trim()}
                >
                  <AuthorPortrait
                    author={author}
                    size="md"
                    idleFloat
                    floatDelay={`${index * 0.7}s`}
                    headDelay={`${index * 1.6}s`}
                    className="h-full w-full"
                  />
                </Link>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="btn btn-secondary min-h-[44px]">
            &larr; Mood
          </Link>
          <p className="text-[13px] text-[var(--ink-3)]">
            {mood === 'demotivate'
              ? 'Demotivate opens on Honest parody first.'
              : 'Motivate opens on the original quote and source.'}
          </p>
        </div>
      </div>
    </AppShell>
  );
}
