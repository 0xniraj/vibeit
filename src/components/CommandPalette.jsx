import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { AUTHORS } from '../data/authors.js';
import { useTheme } from '../hooks/useTheme.js';

function isTextMatch(haystack, terms) {
  return terms.every((term) => haystack.includes(term));
}

export default function CommandPalette({ open, onClose, mood = 'motivate' }) {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const openerRef = useRef(null);
  const skipRestoreRef = useRef(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const safeMood = mood === 'demotivate' ? 'demotivate' : 'motivate';

  const items = useMemo(() => {
    const authorItems = AUTHORS.map((author) => ({
      id: `author-${author.id}`,
      group: 'Authors',
      title: author.name,
      subtitle: `${author.shortRole} · ${author.era}`,
      badge: String(author.quotes.length).padStart(2, '0'),
      thumb: author.portrait,
      searchText: `${author.name} ${author.shortRole} ${author.era} ${author.id}`.toLowerCase(),
      to: `/authors/${author.id}?mood=${safeMood}`,
    }));

    const quoteItems = AUTHORS.flatMap((author) =>
      author.quotes.flatMap((quote, qIndex) => [
        {
          id: `q-${quote.id}-original`,
          group: 'Quotes',
          title: quote.original,
          subtitle: `${author.name} · Original`,
          badge: `${qIndex + 1}/3`,
          searchText: `${quote.original} ${quote.source} ${author.name} original motivate`.toLowerCase(),
          to: `/authors/${author.id}?mood=motivate&quote=${qIndex}`,
        },
        {
          id: `q-${quote.id}-honest`,
          group: 'Quotes',
          title: quote.honest,
          subtitle: `${author.name} · Honest parody`,
          badge: `${qIndex + 1}/3`,
          searchText: `${quote.honest} ${author.name} honest parody demotivate`.toLowerCase(),
          to: `/authors/${author.id}?mood=demotivate&quote=${qIndex}&tone=honest`,
        },
        {
          id: `q-${quote.id}-funny`,
          group: 'Quotes',
          title: quote.funny,
          subtitle: `${author.name} · Funny parody`,
          badge: `${qIndex + 1}/3`,
          searchText: `${quote.funny} ${author.name} funny parody demotivate`.toLowerCase(),
          to: `/authors/${author.id}?mood=demotivate&quote=${qIndex}&tone=funny`,
        },
      ])
    );

    const actionItems = [
      {
        id: 'action-surprise',
        group: 'Actions',
        title: 'Surprise me (random quote)',
        subtitle: 'Jump to a random author, quote, and mood',
        searchText: 'surprise random quote jump shuffle',
        action: 'surprise',
      },
      {
        id: 'action-motivate',
        group: 'Actions',
        title: 'Switch to Motivate',
        subtitle: 'Original verified historical quotes',
        searchText: 'switch motivate original quotes',
        to: '/authors?mood=motivate',
      },
      {
        id: 'action-demotivate',
        group: 'Actions',
        title: 'Switch to Demotivate',
        subtitle: 'Brutally honest and funny parodies',
        searchText: 'switch demotivate parody honest funny',
        to: '/authors?mood=demotivate',
      },
      {
        id: 'action-theme',
        group: 'Actions',
        title: isDark ? 'Switch to light theme' : 'Switch to dark theme',
        subtitle: 'Toggle light and dark theme',
        searchText: 'toggle light dark theme mode appearance',
        action: 'theme',
      },
      {
        id: 'action-top',
        group: 'Actions',
        title: 'Top quotes',
        subtitle: 'Ranked by community votes',
        searchText: 'top quotes ranking leaderboard votes best',
        to: '/top',
      },
      {
        id: 'action-saved',
        group: 'Actions',
        title: 'Saved quotes',
        subtitle: 'Bookmarks stored in this browser',
        searchText: 'saved quotes bookmarks favorites list',
        to: '/saved',
      },
      {
        id: 'action-feedback',
        group: 'Actions',
        title: 'Feedback',
        subtitle: 'Send a private note to the owner',
        searchText: 'feedback message contact note',
        to: '/feedback',
      },
      {
        id: 'action-blog',
        group: 'Actions',
        title: 'Blog',
        subtitle: 'Notes and updates from the owner',
        searchText: 'blog posts notes updates markdown',
        to: '/blog',
      },
      {
        id: 'action-terms',
        group: 'Actions',
        title: 'Terms & Privacy',
        subtitle: 'Voting, feedback, parody, and AI portraits',
        searchText: 'terms privacy legal parody ai',
        to: '/terms',
      },
    ];

    return { authorItems, quoteItems, actionItems };
  }, [safeMood, isDark]);

  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) {
      return [
        ...items.authorItems,
        ...items.actionItems,
        ...items.quoteItems.slice(0, 6),
      ];
    }
    return [
      ...items.authorItems.filter((item) => isTextMatch(item.searchText, terms)),
      ...items.quoteItems.filter((item) => isTextMatch(item.searchText, terms)),
      ...items.actionItems.filter((item) => isTextMatch(item.searchText, terms)),
    ];
  }, [items, query]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      skipRestoreRef.current = false;
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setQuery('');
      setActiveIndex(0);
      if (!dialog.open) {
        dialog.showModal();
      }
      inputRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (activeIndex >= filtered.length) {
      setActiveIndex(0);
    }
  }, [filtered.length, activeIndex]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const node = listRef.current.querySelector(`[data-palette-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, filtered.length]);

  function handleDialogClose() {
    const opener = openerRef.current;
    const skipRestore = skipRestoreRef.current;
    openerRef.current = null;
    skipRestoreRef.current = false;

    if (open) {
      onClose?.();
    }
    if (
      !skipRestore &&
      opener &&
      opener.isConnected &&
      !opener.closest('[inert]') &&
      opener.offsetParent !== null
    ) {
      opener.focus({ preventScroll: true });
    }
  }

  function runItem(item) {
    if (!item) return;

    if (item.action === 'theme') {
      toggleTheme();
      onClose?.();
      return;
    }

    skipRestoreRef.current = true;
    onClose?.();

    if (item.action === 'surprise') {
      const randomAuthor = AUTHORS[Math.floor(Math.random() * AUTHORS.length)];
      const randomQuote = Math.floor(Math.random() * randomAuthor.quotes.length);
      const randomMood = Math.random() < 0.5 ? 'motivate' : 'demotivate';
      const toneQuery =
        randomMood === 'demotivate'
          ? `&tone=${Math.random() < 0.5 ? 'honest' : 'funny'}`
          : '';
      navigate(`/authors/${randomAuthor.id}?mood=${randomMood}&quote=${randomQuote}${toneQuery}`);
      return;
    }

    if (item.to) {
      navigate(item.to);
    }
  }

  function handleInputKeyDown(event) {
    if (filtered.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      runItem(filtered[activeIndex]);
    }
  }

  let lastGroup = null;

  return (
    <dialog
      ref={dialogRef}
      aria-label="Search authors, quotes, and actions"
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      onClose={handleDialogClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
      className="card fixed inset-0 m-auto max-h-[min(560px,calc(100dvh-24px))] w-[min(560px,calc(100vw-24px))] overflow-hidden p-0 text-[var(--ink)] shadow-[var(--sh-xl)]"
    >
      <div className="flex max-h-[min(560px,calc(100dvh-24px))] flex-col">
        <div className="flex items-center gap-2 border-b border-[var(--edge)] bg-[var(--surface)] p-3">
          <label className="field flex min-h-[44px] min-w-0 flex-1 items-center gap-2 px-3 shadow-[var(--sh-sm)]">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0 text-[var(--ink-3)]"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="sr-only">Search authors, quotes, and actions</span>
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Search authors, quotes, or actions…"
              autoComplete="off"
              className="h-10 min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[var(--ink)] placeholder:text-[var(--ink-4)] focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="Close search"
            className="tactile inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-2"
          >
            <kbd className="kbd">esc</kbd>
          </button>
        </div>

        <div
          ref={listRef}
          role="listbox"
          aria-label="Search results"
          className="min-h-0 flex-1 overflow-y-auto bg-[var(--surface)] p-2"
        >
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-[13.5px] font-medium text-[var(--ink-3)]">
              No matches for &ldquo;{query.trim()}&rdquo;.
            </p>
          ) : (
            filtered.map((item, index) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              const isSelected = index === activeIndex;

              return (
                <div key={item.id}>
                  {showGroup && (
                    <p className="label px-2.5 pt-2.5 pb-1">{item.group}</p>
                  )}
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-palette-index={index}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => runItem(item)}
                    className={`flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-[var(--r-sm)] px-2.5 py-2 text-start transition-colors ${
                      isSelected
                        ? 'bg-[var(--ink)] text-[var(--paper)]'
                        : 'text-[var(--ink)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    {item.thumb ? (
                      <img
                        src={item.thumb}
                        alt=""
                        aria-hidden="true"
                        className="size-7 shrink-0 rounded-[var(--r-xs)] border border-[var(--edge-strong)] bg-[#b8b2a7] object-cover object-top"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`grid size-7 shrink-0 place-items-center rounded-[var(--r-xs)] border font-mono text-[11px] font-bold ${
                          isSelected
                            ? 'border-[rgb(255_255_255/0.3)] bg-[rgb(255_255_255/0.16)] text-[var(--paper)]'
                            : 'border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink-3)]'
                        }`}
                      >
                        {item.group === 'Quotes' ? '“”' : '→'}
                      </span>
                    )}

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-bold leading-snug">
                        {item.title}
                      </span>
                      <span
                        className={`block truncate text-[12px] leading-snug ${
                          isSelected ? 'opacity-80' : 'text-[var(--ink-3)]'
                        }`}
                      >
                        {item.subtitle}
                      </span>
                    </span>

                    {item.badge && (
                      <span
                        className={`shrink-0 rounded-[var(--r-xs)] border px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${
                          isSelected
                            ? 'border-[rgb(255_255_255/0.3)] bg-[rgb(255_255_255/0.16)] text-[var(--paper)]'
                            : 'border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink-3)]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--edge)] bg-[var(--paper-2)] px-3 py-2 text-[11.5px] font-medium text-[var(--ink-3)]">
          <span className="inline-flex items-center gap-1">
            <kbd className="kbd">↑</kbd>
            <kbd className="kbd">↓</kbd>
            Move
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="kbd">↵</kbd>
            Open
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="kbd">esc</kbd>
            Close
          </span>
          <span className="ms-auto font-mono tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
          </span>
        </div>
      </div>
    </dialog>
  );
}
