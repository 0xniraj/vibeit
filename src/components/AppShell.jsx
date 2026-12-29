import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { AUTHORS } from '../data/authors.js';
import { useQuoteState } from '../hooks/useQuoteState.js';
import { ALL_QUOTES, getDailyQuote, quoteHref } from '../lib/quotes.js';
import CommandPalette from './CommandPalette.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const FOOTER_LINKS = [
  { to: '/feedback', label: 'Feedback' },
  { to: '/blog', label: 'Blog' },
  { to: '/terms', label: 'Terms' },
];

const SHORTCUTS = [
  { keys: ['⌘', 'K'], alt: ['/'], label: 'Search authors, quotes & actions' },
  { keys: ['?'], label: 'Show keyboard shortcuts' },
  { keys: ['F'], label: 'Flip between Motivate & Demotivate' },
  { keys: ['←', '→'], label: 'Previous / next quote' },
  { keys: ['S'], label: 'Open share card dialog' },
  { keys: ['esc'], label: 'Close open dialog or menu' },
];

const TOTAL_QUOTES = AUTHORS.reduce((sum, author) => sum + author.quotes.length, 0);
const TOTAL_VERSIONS = TOTAL_QUOTES * 3;

function isTypingTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export default function AppShell({
  mood = 'motivate',
  activeAuthorId = null,
  title = null,
  children,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { savedCount, readCount, isAuthorComplete } = useQuoteState();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const aboutDialogRef = useRef(null);
  const shortcutsDialogRef = useRef(null);
  const coffeeDialogRef = useRef(null);
  const settingsDialogRef = useRef(null);
  const openedFromDrawerRef = useRef(false);

  const safeMood = mood === 'demotivate' ? 'demotivate' : 'motivate';
  const daily = getDailyQuote();
  const progressPct = ALL_QUOTES.length > 0 ? Math.round((readCount / ALL_QUOTES.length) * 100) : 0;
  const isTopActive = location.pathname === '/top';
  const isSavedActive = location.pathname === '/saved';
  const isBlogActive =
    location.pathname === '/blog' || location.pathname.startsWith('/blog/');
  const isContactActive = location.pathname === '/feedback';
  const isPrivacyActive = location.pathname === '/terms';

  useEffect(() => {
    if (!drawerOpen) return undefined;

    closeBtnRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  useEffect(() => {
    function handleGlobalKeyDown(event) {
      if (event.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setDrawerOpen(false);
        setSearchOpen(true);
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) {
        return;
      }

      if (event.key === '/') {
        event.preventDefault();
        setDrawerOpen(false);
        setSearchOpen(true);
      } else if (event.key === '?') {
        event.preventDefault();
        openedFromDrawerRef.current = false;
        setDrawerOpen(false);
        shortcutsDialogRef.current?.showModal();
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  function closeDrawer(restoreFocus = false) {
    setDrawerOpen(false);
    if (restoreFocus) {
      menuBtnRef.current?.focus();
    }
  }

  function restoreDrawerFocus() {
    if (openedFromDrawerRef.current) {
      openedFromDrawerRef.current = false;
      if (menuBtnRef.current && menuBtnRef.current.offsetParent !== null) {
        menuBtnRef.current.focus();
      }
    }
  }

  function openSearch() {
    setDrawerOpen(false);
    setSearchOpen(true);
  }

  function openModal(dialogRef) {
    openedFromDrawerRef.current = drawerOpen;
    setDrawerOpen(false);
    dialogRef.current?.showModal();
  }

  function handleMoodSwitch(nextMood) {
    setDrawerOpen(false);
    const target = activeAuthorId
      ? `/authors/${activeAuthorId}?mood=${nextMood}`
      : `/authors?mood=${nextMood}`;
    navigate(target);
  }

  function handleSurprise() {
    setDrawerOpen(false);
    const randomAuthor = AUTHORS[Math.floor(Math.random() * AUTHORS.length)];
    const randomQuote = Math.floor(Math.random() * randomAuthor.quotes.length);
    const randomMood = Math.random() < 0.5 ? 'motivate' : 'demotivate';
    const toneQuery =
      randomMood === 'demotivate'
        ? `&tone=${Math.random() < 0.5 ? 'honest' : 'funny'}`
        : '';
    navigate(`/authors/${randomAuthor.id}?mood=${randomMood}&quote=${randomQuote}${toneQuery}`);
  }

  const asideVisibility = drawerOpen
    ? 'fixed inset-y-0 start-0 z-40 flex w-[256px] max-w-[calc(100vw-48px)] shadow-[var(--sh-xl)] md:sticky md:top-14 md:z-auto md:h-[calc(100dvh-3.5rem)] md:max-w-none md:shadow-none'
    : 'hidden md:sticky md:top-14 md:h-[calc(100dvh-3.5rem)]';

  const tabletCollapseClass = sidebarCollapsed ? 'md:hidden lg:flex' : 'md:flex';

  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip bg-[var(--paper)] text-[var(--ink)]">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-[var(--edge)] bg-[var(--surface)] px-4 md:px-6">
        <button
          ref={menuBtnRef}
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open authors menu"
          aria-expanded={drawerOpen}
          aria-controls="vibeit-sidebar"
          className="tactile inline-flex size-11 min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--r-sm)] md:hidden"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={sidebarCollapsed ? 'Expand authors sidebar' : 'Collapse authors sidebar'}
          aria-expanded={!sidebarCollapsed}
          aria-controls="vibeit-sidebar"
          className="tactile hidden size-11 min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--r-sm)] md:inline-flex lg:hidden"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M9 4v16" />
          </svg>
        </button>

        <Link
          to="/"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-[17px] font-black tracking-[-0.04em] text-[var(--ink)] hover:opacity-80"
        >
          <span
            className="grid size-6 shrink-0 place-items-center rounded-[5px] bg-[var(--ink)] font-mono text-[11px] font-bold text-[var(--paper)]"
            aria-hidden="true"
          >
            V
          </span>
          Vibeit
        </Link>

        {title && (
          <>
            <span className="h-4 w-px shrink-0 bg-[var(--edge-strong)]" aria-hidden="true" />
            <span className="label min-w-0 truncate">{title}</span>
          </>
        )}

        <div className="ms-auto flex shrink-0 items-center gap-2">
          <ThemeToggle />
        </div>
      </header>

      <div className="flex min-w-0 flex-1">
        {drawerOpen && (
          <button
            type="button"
            aria-label="Close authors menu backdrop"
            onClick={() => closeDrawer(true)}
            className="fixed inset-0 z-30 cursor-default bg-[rgb(17_17_17/0.45)] md:hidden"
          />
        )}

        <aside
          id="vibeit-sidebar"
          aria-label="Authors sidebar"
          className={`${asideVisibility} ${tabletCollapseClass} shrink-0 flex-col border-e border-[var(--edge)] bg-[var(--paper-2)] md:w-[256px]`}
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--edge)] px-4 md:hidden">
            <Link
              to="/"
              onClick={() => closeDrawer(false)}
              className="inline-flex min-h-[44px] items-center gap-2 text-[16px] font-black tracking-[-0.04em] text-[var(--ink)]"
            >
              <span
                className="grid size-6 shrink-0 place-items-center rounded-[5px] bg-[var(--ink)] font-mono text-[11px] font-bold text-[var(--paper)]"
                aria-hidden="true"
              >
                V
              </span>
              Vibeit
            </Link>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => closeDrawer(true)}
              aria-label="Close authors menu"
              className="tactile inline-flex size-11 min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] md:hidden"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-3">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={openSearch}
                aria-label="Search authors and quotes"
                className="field flex min-h-[44px] w-full cursor-pointer items-center gap-2 px-2.5 text-[13.5px] font-semibold text-[var(--ink-3)] shadow-[var(--sh-sm)] hover:text-[var(--ink)]"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <span>Search…</span>
                <span className="ms-auto inline-flex items-center gap-0.5" aria-hidden="true">
                  <kbd className="kbd">⌘</kbd>
                  <kbd className="kbd">K</kbd>
                </span>
              </button>

              <div
                role="group"
                aria-label="Mood switch"
                className="grid grid-cols-2 gap-1 rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface-2)] p-1"
              >
                <button
                  type="button"
                  aria-pressed={safeMood === 'motivate'}
                  onClick={() => handleMoodSwitch('motivate')}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-2 text-[12.5px] font-bold transition-colors ${
                    safeMood === 'motivate'
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                  }`}
                >
                  Motivate
                </button>
                <button
                  type="button"
                  aria-pressed={safeMood === 'demotivate'}
                  onClick={() => handleMoodSwitch('demotivate')}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-2 text-[12.5px] font-bold transition-colors ${
                    safeMood === 'demotivate'
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                  }`}
                >
                  Demotivate
                </button>
              </div>

              <button
                type="button"
                onClick={handleSurprise}
                className="tactile flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-[var(--r-sm)] px-2.5 text-[13px] font-bold text-[var(--ink)]"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0 text-[var(--ink-2)]"
                  aria-hidden="true"
                >
                  <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
                </svg>
                <span>Surprise me</span>
              </button>
            </div>

            <div>
              <h2 className="label px-2 pb-1.5">Discover</h2>
              <nav aria-label="Discover" className="flex flex-col gap-1">
                <Link
                  to="/top"
                  onClick={() => closeDrawer(false)}
                  aria-current={isTopActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center gap-2.5 rounded-[var(--r-sm)] border px-2.5 py-1.5 text-[13.5px] font-bold transition-colors ${
                    isTopActive
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                      : 'border-transparent text-[var(--ink)] hover:border-[var(--edge)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={isTopActive ? 'shrink-0' : 'shrink-0 text-[var(--ink-2)]'}
                    aria-hidden="true"
                  >
                    <path d="M5 20v-6M12 20V4M19 20v-10" />
                  </svg>
                  <span className="min-w-0 flex-1 truncate">Top quotes</span>
                  <span
                    className={`shrink-0 rounded-[var(--r-xs)] border px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${
                      isTopActive
                        ? 'border-[rgb(255_255_255/0.3)] bg-[rgb(255_255_255/0.16)] text-[var(--paper)]'
                        : 'border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink-3)]'
                    }`}
                  >
                    {String(ALL_QUOTES.length).padStart(2, '0')}
                  </span>
                </Link>

                <Link
                  to="/saved"
                  onClick={() => closeDrawer(false)}
                  aria-current={isSavedActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center gap-2.5 rounded-[var(--r-sm)] border px-2.5 py-1.5 text-[13.5px] font-bold transition-colors ${
                    isSavedActive
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                      : 'border-transparent text-[var(--ink)] hover:border-[var(--edge)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill={isSavedActive ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={isSavedActive ? 'shrink-0' : 'shrink-0 text-[var(--ink-2)]'}
                    aria-hidden="true"
                  >
                    <path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-3.8L6 22Z" />
                  </svg>
                  <span className="min-w-0 flex-1 truncate">Saved</span>
                  <span
                    className={`shrink-0 rounded-[var(--r-xs)] border px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${
                      isSavedActive
                        ? 'border-[rgb(255_255_255/0.3)] bg-[rgb(255_255_255/0.16)] text-[var(--paper)]'
                        : 'border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink-3)]'
                    }`}
                  >
                    {String(savedCount).padStart(2, '0')}
                  </span>
                </Link>
              </nav>
            </div>

            <Link
              to={quoteHref(daily.authorId, daily.quoteIndex, 'original')}
              onClick={() => closeDrawer(false)}
              className="card-flat flex flex-col gap-2 p-2.5 transition-colors hover:border-[var(--edge-strong)] hover:bg-[var(--surface-2)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="label">Daily flip</span>
                <span className="font-mono text-[10.5px] font-semibold tabular-nums text-[var(--ink-3)]">
                  {daily.dateLabel.slice(5)}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <img
                  src={daily.author.portrait}
                  alt=""
                  aria-hidden="true"
                  className="size-7 shrink-0 rounded-[var(--r-xs)] border border-[var(--edge-strong)] bg-[#b8b2a7] object-cover object-top"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-bold leading-tight text-[var(--ink)]">
                    {daily.author.name}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[var(--ink-3)]">
                    {daily.quote.original}
                  </span>
                </span>
              </div>
            </Link>

            <div>
              <h2 className="label px-2 pb-1.5">Authors</h2>
              <nav aria-label="Authors" className="flex flex-col gap-1">
                {AUTHORS.map((author) => {
                  const isActive = author.id === activeAuthorId;
                  const complete = isAuthorComplete(author);
                  return (
                    <Link
                      key={author.id}
                      to={`/authors/${author.id}?mood=${safeMood}`}
                      onClick={() => closeDrawer(false)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex min-h-[44px] items-center gap-2.5 rounded-[var(--r-sm)] border px-2 py-1.5 text-[13.5px] font-bold transition-colors ${
                        isActive
                          ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                          : 'border-transparent text-[var(--ink)] hover:border-[var(--edge)] hover:bg-[var(--surface)]'
                      }`}
                    >
                      <img
                        src={author.portrait}
                        alt=""
                        aria-hidden="true"
                        className={`size-7 shrink-0 rounded-[var(--r-xs)] border bg-[#b8b2a7] object-cover object-top ${
                          isActive
                            ? 'border-[rgb(255_255_255/0.3)]'
                            : 'border-[var(--edge-strong)]'
                        }`}
                      />
                      <span className="min-w-0 flex-1 truncate">{author.name}</span>
                      {complete && (
                        <>
                          <span
                            aria-hidden="true"
                            className={`size-1.5 shrink-0 rounded-full ${
                              isActive ? 'bg-[var(--paper)]' : 'bg-[var(--ink)]'
                            }`}
                          />
                          <span className="sr-only"> (all read)</span>
                        </>
                      )}
                      <span
                        className={`shrink-0 rounded-[var(--r-xs)] border px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${
                          isActive
                            ? 'border-[rgb(255_255_255/0.3)] bg-[rgb(255_255_255/0.16)] text-[var(--paper)]'
                            : 'border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink-3)]'
                        }`}
                      >
                        {String(author.quotes.length).padStart(2, '0')}
                      </span>
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-2.5 px-1">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="label">Reading progress</span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--ink-3)]">
                    {readCount} / {ALL_QUOTES.length}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Reading progress"
                  aria-valuemin={0}
                  aria-valuemax={ALL_QUOTES.length}
                  aria-valuenow={readCount}
                  className="h-1.5 w-full overflow-hidden rounded-full border border-[var(--edge)] bg-[var(--surface-2)]"
                >
                  <div
                    className="h-full bg-[var(--ink)] transition-[width] duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <Link
                to="/feedback?prefill=author"
                onClick={() => closeDrawer(false)}
                className="card-flat stripes mt-2.5 flex min-h-[44px] flex-col gap-0.5 border-dashed border-[var(--edge-strong)] px-3 py-2.5 transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface)]"
              >
                <span className="text-[12px] font-semibold text-[var(--ink-2)]">
                  More authors coming soon
                </span>
                <span className="text-[11.5px] font-medium text-[var(--ink-3)]">
                  Suggest one &rarr;
                </span>
              </Link>
            </div>
          </div>

          <div className="mt-auto shrink-0 border-t border-[var(--edge)] p-3">
            <div className="mb-2.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => openModal(shortcutsDialogRef)}
                className="flex min-h-[44px] cursor-pointer items-center justify-between gap-1 rounded-[var(--r-sm)] border border-transparent px-2 text-[12.5px] font-semibold text-[var(--ink-2)] transition-colors hover:border-[var(--edge)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
              >
                <span className="truncate">Shortcuts</span>
                <kbd className="kbd shrink-0" aria-hidden="true">?</kbd>
              </button>
              <button
                type="button"
                onClick={() => openModal(aboutDialogRef)}
                className="flex min-h-[44px] cursor-pointer items-center justify-between gap-1 rounded-[var(--r-sm)] border border-transparent px-2 text-[12.5px] font-semibold text-[var(--ink-2)] transition-colors hover:border-[var(--edge)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
              >
                <span className="truncate">About me</span>
                <span className="shrink-0 font-mono text-[11px] text-[var(--ink-3)]" aria-hidden="true">
                  i
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => openModal(coffeeDialogRef)}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--r)] border border-[rgb(42_39_35/0.22)] bg-[#e3c76b] px-3 text-[13.5px] font-bold text-[#221f18] shadow-[var(--sh-sm)] transition-transform hover:-translate-y-0.5 hover:bg-[#ebd17b] active:translate-y-0"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
                aria-hidden="true"
              >
                <path d="M4 10h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-5Z" />
                <path d="M16 11h2a2.5 2.5 0 0 1 0 5h-2" />
                <path d="M7 4v3M11 3v4M15 4v3" />
              </svg>
              <span>Buy me a coffee</span>
            </button>

            <nav
              aria-label="Sidebar links"
              className="mt-2.5 flex items-center justify-between gap-1 text-[11.5px] font-semibold"
            >
              <Link
                to="/blog"
                onClick={() => closeDrawer(false)}
                aria-current={isBlogActive ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center whitespace-nowrap px-1 transition-colors ${
                  isBlogActive
                    ? 'text-[var(--ink)] underline decoration-2 underline-offset-4'
                    : 'text-[var(--ink-3)] hover:text-[var(--ink)] hover:underline hover:underline-offset-4'
                }`}
              >
                Blog
              </Link>
              <Link
                to="/feedback"
                onClick={() => closeDrawer(false)}
                aria-current={isContactActive ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center whitespace-nowrap px-1 transition-colors ${
                  isContactActive
                    ? 'text-[var(--ink)] underline decoration-2 underline-offset-4'
                    : 'text-[var(--ink-3)] hover:text-[var(--ink)] hover:underline hover:underline-offset-4'
                }`}
              >
                Contact
              </Link>
              <Link
                to="/terms"
                onClick={() => closeDrawer(false)}
                aria-current={isPrivacyActive ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center whitespace-nowrap px-1 transition-colors ${
                  isPrivacyActive
                    ? 'text-[var(--ink)] underline decoration-2 underline-offset-4'
                    : 'text-[var(--ink-3)] hover:text-[var(--ink)] hover:underline hover:underline-offset-4'
                }`}
              >
                Privacy
              </Link>
              <button
                type="button"
                onClick={() => openModal(settingsDialogRef)}
                className="inline-flex min-h-[44px] cursor-pointer items-center whitespace-nowrap px-1 text-[var(--ink-3)] transition-colors hover:text-[var(--ink)] hover:underline hover:underline-offset-4"
              >
                Settings
              </button>
            </nav>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="min-w-0 flex-1 overflow-y-auto overflow-x-clip bg-[var(--paper)]">
            {children}
          </main>

          <footer className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-[var(--edge)] bg-[var(--surface)] px-4 py-1 md:px-6">
            <span className="hidden items-center gap-2 font-mono text-[11.5px] font-medium tabular-nums text-[var(--ink-3)] sm:inline-flex">
              <span
                className="size-2 shrink-0 rounded-full border border-[var(--edge-strong)] bg-[var(--ink)]"
                aria-hidden="true"
              />
              {AUTHORS.length} authors · {TOTAL_QUOTES} quotes · {TOTAL_VERSIONS} versions
            </span>

            <nav
              aria-label="Footer"
              className="flex flex-wrap items-center gap-x-1 gap-y-0.5 sm:ms-auto"
            >
              {FOOTER_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="inline-flex min-h-[44px] items-center rounded-[var(--r-sm)] px-2.5 text-[12.5px] font-semibold text-[var(--ink-3)] hover:text-[var(--ink)] hover:underline hover:decoration-2"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </footer>
        </div>
      </div>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        mood={safeMood}
      />

      <dialog
        ref={shortcutsDialogRef}
        aria-labelledby="shortcuts-dialog-title"
        onClose={restoreDrawerFocus}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close();
          }
        }}
        className="card fixed inset-0 m-auto max-h-[calc(100dvh-24px)] w-[min(440px,calc(100vw-24px))] overflow-y-auto p-6 text-[var(--ink)] shadow-[var(--sh-xl)]"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="shortcuts-dialog-title"
              className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--ink)]"
            >
              Keyboard shortcuts
            </h2>
            <button
              type="button"
              onClick={() => shortcutsDialogRef.current?.close()}
              aria-label="Close shortcuts dialog"
              className="tactile inline-flex size-11 min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[var(--r-sm)]"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <ul className="m-0 flex list-none flex-col divide-y divide-[var(--line-soft)] p-0">
            {SHORTCUTS.map((shortcut) => (
              <li
                key={shortcut.label}
                className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]"
              >
                <span className="font-medium text-[var(--ink-2)]">{shortcut.label}</span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  {shortcut.keys.map((key) => (
                    <kbd key={key} className="kbd">{key}</kbd>
                  ))}
                  {shortcut.alt && (
                    <>
                      <span className="text-[11px] text-[var(--ink-3)]">/</span>
                      {shortcut.alt.map((key) => (
                        <kbd key={key} className="kbd">{key}</kbd>
                      ))}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => shortcutsDialogRef.current?.close()}
              className="btn btn-primary min-h-[44px]"
            >
              Close
            </button>
          </div>
        </div>
      </dialog>

      <dialog
        ref={aboutDialogRef}
        aria-labelledby="about-dialog-title"
        onClose={restoreDrawerFocus}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close();
          }
        }}
        className="card fixed inset-0 m-auto max-h-[calc(100dvh-24px)] w-[min(440px,calc(100vw-24px))] overflow-y-auto p-6 text-[var(--ink)] shadow-[var(--sh-xl)]"
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="about-dialog-title"
              className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--ink)]"
            >
              About me
            </h2>
            <span className="rounded-[var(--r-xs)] border border-[var(--edge)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--ink-3)]">
              Phase 1
            </span>
          </div>
          <p className="text-[14px] leading-relaxed text-[var(--ink-2)]">
            [PLACEHOLDER] Short student-maker bio goes here. Vibeit pairs real historical quotes
            with clearly labeled parody takes so visitors can flip between motivation and honest
            self-reflection.
          </p>
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => aboutDialogRef.current?.close()}
              className="btn btn-primary min-h-[44px]"
            >
              Close
            </button>
          </div>
        </div>
      </dialog>

      <dialog
        ref={coffeeDialogRef}
        aria-labelledby="coffee-dialog-title"
        onClose={restoreDrawerFocus}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close();
          }
        }}
        className="card fixed inset-0 m-auto max-h-[calc(100dvh-24px)] w-[min(420px,calc(100vw-24px))] overflow-y-auto p-6 text-[var(--ink)] shadow-[var(--sh-xl)]"
      >
        <div className="flex flex-col gap-3">
          <h2
            id="coffee-dialog-title"
            className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--ink)]"
          >
            Buy me a coffee
          </h2>
          <p className="text-[14px] leading-relaxed text-[var(--ink-2)]">
            Buy me a coffee link is coming soon. Plug in your URL here when ready.
          </p>
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => coffeeDialogRef.current?.close()}
              className="btn btn-primary min-h-[44px]"
            >
              Close
            </button>
          </div>
        </div>
      </dialog>

      <dialog
        ref={settingsDialogRef}
        aria-labelledby="settings-dialog-title"
        onClose={restoreDrawerFocus}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close();
          }
        }}
        className="card fixed inset-0 m-auto max-h-[calc(100dvh-24px)] w-[min(420px,calc(100vw-24px))] overflow-y-auto p-6 text-[var(--ink)] shadow-[var(--sh-xl)]"
      >
        <div className="flex flex-col gap-3">
          <h2
            id="settings-dialog-title"
            className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--ink)]"
          >
            Settings
          </h2>
          <p className="text-[14px] leading-relaxed text-[var(--ink-2)]">
            Settings coming soon — preferences will live here later.
          </p>
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => settingsDialogRef.current?.close()}
              className="btn btn-primary min-h-[44px]"
            >
              Close
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
