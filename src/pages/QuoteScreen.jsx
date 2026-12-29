import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router';
import { getAuthorById, PARODY_LABEL } from '../data/authors.js';
import { useQuoteVotes, voteKeyOf } from '../hooks/useQuoteVotes.js';
import { useQuoteState } from '../hooks/useQuoteState.js';
import { useTheme } from '../hooks/useTheme.js';
import AppShell from '../components/AppShell.jsx';
import AuthorPortrait from '../components/AuthorPortrait.jsx';
import ShareModal from '../components/ShareModal.jsx';

function parseQuoteParam(raw, total) {
  if (raw === null || raw === '') return 0;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return 0;
  return Math.min(Math.max(n, 0), total - 1);
}

function parseToneParam(raw) {
  return raw === 'funny' ? 'funny' : 'honest';
}

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export default function QuoteScreen() {
  const { authorId } = useParams();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const author = getAuthorById(authorId);

  const mood = searchParams.get('mood') === 'demotivate' ? 'demotivate' : 'motivate';
  const isDemotivate = mood === 'demotivate';
  const quoteParam = searchParams.get('quote');
  const tone = parseToneParam(searchParams.get('tone'));

  const [shareOpen, setShareOpen] = useState(false);
  const { isDark } = useTheme();
  const { isSaved, toggleSaved, markRead } = useQuoteState();
  const {
    totals,
    myVotes,
    loading,
    savingKey,
    statusMessage,
    error,
    isConfigured,
    castVote,
  } = useQuoteVotes();

  const portraitSlotRef = useRef(null);
  const lastAnimatedKeyRef = useRef(null);
  const motivateFlipRef = useRef(null);
  const demotivateFlipRef = useRef(null);
  const pendingFlipFocusRef = useRef(false);

  useEffect(() => {
    setShareOpen(false);
  }, [authorId, quoteParam]);

  useEffect(() => {
    if (!pendingFlipFocusRef.current) return;
    pendingFlipFocusRef.current = false;
    const target = isDemotivate ? demotivateFlipRef.current : motivateFlipRef.current;
    target?.focus({ preventScroll: true });
  }, [isDemotivate]);

  useLayoutEffect(() => {
    if (!author) return undefined;
    if (lastAnimatedKeyRef.current === location.key) return undefined;

    const from = location.state;
    if (!from?.fromRect || from?.fromAuthorId !== author.id) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const el = portraitSlotRef.current;
    if (!el) return undefined;

    const toRect = el.getBoundingClientRect();
    const dx = from.fromRect.left - toRect.left;
    const dy = from.fromRect.top - toRect.top;
    if (Math.hypot(dx, dy) <= 4) return undefined;

    lastAnimatedKeyRef.current = location.key;

    let rafId = null;
    let timerId = null;

    function cleanupInline() {
      el.style.transition = '';
      el.style.transform = '';
      el.style.willChange = '';
    }

    function handleTransitionEnd(e) {
      if (e.target === el && e.propertyName === 'transform') {
        el.removeEventListener('transitionend', handleTransitionEnd);
        if (timerId !== null) {
          window.clearTimeout(timerId);
          timerId = null;
        }
        cleanupInline();
      }
    }

    el.style.transition = 'none';
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    el.style.willChange = 'transform';
    el.getBoundingClientRect();

    el.addEventListener('transitionend', handleTransitionEnd);
    rafId = window.requestAnimationFrame(() => {
      rafId = null;
      el.style.transition = 'transform 0.46s cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = 'translate3d(0, 0, 0)';
    });
    timerId = window.setTimeout(() => {
      timerId = null;
      el.removeEventListener('transitionend', handleTransitionEnd);
      cleanupInline();
    }, 560);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        lastAnimatedKeyRef.current = null;
      }
      if (timerId !== null) window.clearTimeout(timerId);
      el.removeEventListener('transitionend', handleTransitionEnd);
      cleanupInline();
    };
  }, [author, location.key, location.state]);

  const totalQuotes = author ? author.quotes.length : 1;
  const safeIndex = author ? parseQuoteParam(quoteParam, totalQuotes) : 0;
  const quote = author ? author.quotes[safeIndex] : null;

  useEffect(() => {
    if (!quote) return;
    markRead(quote.id);
  }, [quote, markRead]);

  function setToneParam(nextTone) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextTone === 'funny') {
          next.set('tone', 'funny');
        } else {
          next.delete('tone');
        }
        return next;
      },
      { replace: true }
    );
  }

  function handleFlip() {
    const nextMood = isDemotivate ? 'motivate' : 'demotivate';
    pendingFlipFocusRef.current = true;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('mood', nextMood);
      if (nextMood === 'demotivate') {
        next.delete('tone');
      }
      return next;
    });
  }

  function handlePrev() {
    const prevIndex = (safeIndex - 1 + totalQuotes) % totalQuotes;
    setShareOpen(false);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('quote', String(prevIndex));
        return next;
      },
      { replace: true }
    );
  }

  function handleNext() {
    const nextIndex = (safeIndex + 1) % totalQuotes;
    setShareOpen(false);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('quote', String(nextIndex));
        return next;
      },
      { replace: true }
    );
  }

  useEffect(() => {
    if (!author) return undefined;

    function handleKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      if (document.querySelector('dialog[open]')) return;

      const key = e.key.toLowerCase();
      if (key === 'f') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (key === 's') {
        e.preventDefault();
        setShareOpen(true);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!author) {
    return <Navigate to="/authors" replace />;
  }

  const parodyText = tone === 'funny' ? quote.funny : quote.honest;

  function renderTopRow(faceMood) {
    const faceIsDemotivate = faceMood === 'demotivate';
    const faceVersion = faceIsDemotivate ? tone : 'original';
    const saved = isSaved(quote.id, faceVersion);

    return (
      /* Card top row: Save + Share aligned top right */
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          aria-pressed={saved}
          aria-label={
            saved ? `Remove saved ${faceVersion} quote` : `Save ${faceVersion} quote`
          }
          onClick={() => toggleSaved(quote.id, faceVersion)}
          className={
            saved
              ? 'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[var(--r)] border border-[var(--ink)] bg-[var(--ink)] px-3 text-[13px] font-semibold text-[var(--paper)] transition-colors'
              : 'btn btn-secondary min-h-[44px] min-w-[44px] gap-1.5 px-3'
          }
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill={saved ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
          </svg>
          <span className="hidden sm:inline">{saved ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setShareOpen(true)}
          className="btn btn-secondary min-h-[44px] px-4"
        >
          Share
        </button>
      </div>
    );
  }

  function renderBottomRow(faceMood) {
    const faceIsDemotivate = faceMood === 'demotivate';
    const faceVersion = faceIsDemotivate ? tone : 'original';
    const key = voteKeyOf(quote.id, faceVersion);
    const myVote = myVotes[key] ?? 0;
    const count = totals[key] ?? { upvotes: 0, downvotes: 0 };
    const isSaving = savingKey === key;
    const versionLabel =
      faceVersion === 'original' ? 'original quote' : `${faceVersion} parody`;
    const showLoadingDash = loading && isConfigured;
    const upCountLabel = showLoadingDash
      ? 'loading count'
      : `${count.upvotes} ${count.upvotes === 1 ? 'vote' : 'votes'}`;
    const downCountLabel = showLoadingDash
      ? 'loading count'
      : `${count.downvotes} ${count.downvotes === 1 ? 'vote' : 'votes'}`;
    const upAria =
      myVote === 1
        ? `Remove upvote on ${versionLabel} (${upCountLabel})`
        : `Upvote ${versionLabel} (${upCountLabel})`;
    const downAria =
      myVote === -1
        ? `Remove downvote on ${versionLabel} (${downCountLabel})`
        : `Downvote ${versionLabel} (${downCountLabel})`;

    return (
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line-soft)] pt-4">
        <div className="flex items-center gap-2" role="group" aria-label={`Vote on ${versionLabel}`}>
          <button
            type="button"
            disabled={isSaving}
            aria-label={upAria}
            aria-pressed={myVote === 1}
            onClick={() => castVote(quote.id, faceVersion, 1)}
            className={`inline-flex min-h-[44px] min-w-[54px] cursor-pointer items-center justify-center gap-1.5 rounded-[var(--r)] border px-3 font-mono text-[14px] font-semibold tabular-nums transition-colors disabled:cursor-wait disabled:opacity-60 ${
              myVote === 1
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                : 'tactile'
            }`}
          >
            <span aria-hidden="true" className="font-sans text-[16px] font-bold leading-none">
              +
            </span>
            <span>{showLoadingDash ? '–' : count.upvotes}</span>
          </button>
          <button
            type="button"
            disabled={isSaving}
            aria-label={downAria}
            aria-pressed={myVote === -1}
            onClick={() => castVote(quote.id, faceVersion, -1)}
            className={`inline-flex min-h-[44px] min-w-[54px] cursor-pointer items-center justify-center gap-1.5 rounded-[var(--r)] border px-3 font-mono text-[14px] font-semibold tabular-nums transition-colors disabled:cursor-wait disabled:opacity-60 ${
              myVote === -1
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                : 'tactile'
            }`}
          >
            <span aria-hidden="true" className="font-sans text-[16px] font-bold leading-none">
              &minus;
            </span>
            <span>{showLoadingDash ? '–' : count.downvotes}</span>
          </button>
        </div>

        <button
          ref={faceIsDemotivate ? demotivateFlipRef : motivateFlipRef}
          type="button"
          onClick={handleFlip}
          aria-label={
            faceIsDemotivate ? 'Flip to Motivate quote' : 'Flip to Demotivate parody'
          }
          className="btn btn-primary min-h-[44px] px-4 sm:px-5"
        >
          <span>Flip</span>
          <span aria-hidden="true" className="text-[12px] font-normal opacity-80">
            {faceIsDemotivate ? 'to Motivate' : 'to Demotivate'}
          </span>
        </button>
      </div>
    );
  }

  return (
    <AppShell mood={mood} activeAuthorId={author.id} title={author.name}>
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8 md:flex-row md:items-start lg:gap-7 lg:px-8">
        {/* Author portrait column: stacked top on phone, compact left on tablet, full left on desktop */}
        <aside ref={portraitSlotRef} className="w-full shrink-0 md:w-[228px] lg:w-[296px] xl:w-[336px]">
          <div className="mx-auto w-full max-w-[300px] md:max-w-none lg:hidden">
            <AuthorPortrait
              author={author}
              size="sm"
              selected
              idleFloat
              floatDelay="0.3s"
              headDelay="0.6s"
              className="w-full"
            />
          </div>
          <div className="hidden lg:block">
            <AuthorPortrait
              author={author}
              size="lg"
              selected
              idleFloat
              floatDelay="0.3s"
              headDelay="0.6s"
              className="w-full"
            />
          </div>
        </aside>

        {/* Quote card + navigation controls */}
        <div className="quote-panel-enter flex min-w-0 flex-1 flex-col gap-4">
          <div className="quote-flip-scene">
            <div className={`quote-flip-inner ${isDemotivate ? 'is-flipped' : ''}`}>
              {/* Front face: Motivate */}
              <article
                aria-hidden={isDemotivate}
                inert={isDemotivate || undefined}
                className="card quote-flip-face flex min-h-[340px] flex-col justify-between gap-6 p-5 sm:min-h-[400px] sm:p-7 lg:min-h-[448px]"
              >
                {renderTopRow('motivate')}

                <div className="flex flex-1 flex-col items-center justify-center gap-4 py-3 text-center">
                  <p className="label">Motivate &middot; Original quote</p>

                  <div key={safeIndex} className="quote-text-enter flex flex-col items-center gap-4">
                    <blockquote className="m-0 max-w-[34ch] text-[20px] font-semibold leading-[1.35] tracking-[-0.02em] text-[var(--ink)] [overflow-wrap:anywhere] sm:text-[24px] lg:text-[26px]">
                      {quote.original}
                    </blockquote>

                    <p className="m-0 text-[13px] text-[var(--ink-3)] [overflow-wrap:anywhere]">
                      {quote.source}
                    </p>
                  </div>
                </div>

                {renderBottomRow('motivate')}
              </article>

              {/* Back face: Demotivate */}
              <article
                aria-hidden={!isDemotivate}
                inert={!isDemotivate || undefined}
                className="card quote-flip-face quote-flip-back flex min-h-[340px] flex-col justify-between gap-6 p-5 sm:min-h-[400px] sm:p-7 lg:min-h-[448px]"
              >
                {renderTopRow('demotivate')}

                <div className="flex flex-1 flex-col items-center justify-center gap-4 py-3 text-center">
                  <p className="inline-flex max-w-full items-center rounded-[var(--r)] border border-[var(--edge-strong)] bg-[var(--surface-2)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ink)] sm:text-[13px]">
                    {PARODY_LABEL(author.name)}
                  </p>

                  <div
                    role="group"
                    aria-label="Parody tone"
                    className="inline-flex items-center gap-1 rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface-2)] p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={tone === 'honest'}
                      onClick={() => setToneParam('honest')}
                      className={`inline-flex min-h-[44px] min-w-[78px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-3.5 text-[13px] font-semibold transition-colors ${
                        tone === 'honest'
                          ? 'bg-[var(--ink)] text-[var(--paper)]'
                          : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                      }`}
                    >
                      Honest
                    </button>
                    <button
                      type="button"
                      aria-pressed={tone === 'funny'}
                      onClick={() => setToneParam('funny')}
                      className={`inline-flex min-h-[44px] min-w-[78px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-3.5 text-[13px] font-semibold transition-colors ${
                        tone === 'funny'
                          ? 'bg-[var(--ink)] text-[var(--paper)]'
                          : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                      }`}
                    >
                      Funny
                    </button>
                  </div>

                  <div
                    key={`${safeIndex}-${tone}`}
                    className="quote-text-enter flex flex-col items-center gap-4"
                  >
                    <blockquote className="m-0 max-w-[34ch] text-[20px] font-semibold leading-[1.35] tracking-[-0.02em] text-[var(--ink)] [overflow-wrap:anywhere] sm:text-[24px] lg:text-[26px]">
                      {parodyText}
                    </blockquote>
                  </div>
                </div>

                {renderBottomRow('demotivate')}
              </article>
            </div>
          </div>

          {/* Single live region outside the flip card */}
          <p
            role="status"
            aria-live="polite"
            className={`m-0 px-1 text-[12px] ${
              error ? 'font-medium text-[var(--ink)]' : 'text-[var(--ink-3)]'
            }`}
          >
            {error
              ? error
              : statusMessage
                ? statusMessage
                : !isConfigured
                  ? "Voting isn't connected yet — add Supabase keys to .env.local to save live votes."
                  : 'One anonymous vote per quote version. Click again to remove.'}
          </p>

          {/* Controls row below quote card */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to={`/authors?mood=${mood}`} className="btn btn-secondary min-h-[44px]">
              &larr; Authors
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous quote"
                className="btn btn-secondary min-h-[44px] px-3.5"
              >
                Prev
              </button>
              <span
                aria-live="polite"
                className="min-w-[48px] text-center font-mono text-[13px] font-semibold tabular-nums text-[var(--ink-2)]"
              >
                {safeIndex + 1} / {totalQuotes}
              </span>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next quote"
                className="btn btn-secondary min-h-[44px] px-3.5"
              >
                Next
              </button>
            </div>

            <Link
              to="/feedback"
              className="inline-flex min-h-[44px] items-center rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface)] px-3.5 text-[13px] font-semibold text-[var(--ink-2)] hover:bg-[var(--hover)] hover:text-[var(--ink)]"
            >
              Feedback
            </Link>
          </div>

          <div
            aria-label="Keyboard shortcuts"
            className="hidden flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--line-soft)] pt-2 text-[12px] text-[var(--ink-3)] md:flex"
          >
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd">F</kbd> Flip
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd">&larr;</kbd>
              <kbd className="kbd">&rarr;</kbd> Quotes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd">S</kbd> Share
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd">&#8984;K</kbd> Search
            </span>
          </div>
        </div>
      </div>

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        author={author}
        quoteId={quote.id}
        version={isDemotivate ? tone : 'original'}
        text={isDemotivate ? parodyText : quote.original}
        subLabel={isDemotivate ? PARODY_LABEL(author.name) : quote.source}
        isParody={isDemotivate}
        isDark={isDark}
      />
    </AppShell>
  );
}
