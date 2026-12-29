import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AUTHORS } from '../data/authors.js';
import ThemeToggle from '../components/ThemeToggle.jsx';
import CommandPalette from '../components/CommandPalette.jsx';

const MOODS = [
  {
    id: 'motivate',
    title: 'Motivate',
    note: 'Real words from each thinker, with source notes.',
    meta: 'Original quotes',
  },
  {
    id: 'demotivate',
    title: 'Demotivate',
    note: 'Bluntly honest and funny parodies, clearly labeled.',
    meta: 'Parody mode',
  },
];

const FOOTER_LINKS = [
  { to: '/feedback', label: 'Feedback' },
  { to: '/blog', label: 'Blog' },
  { to: '/terms', label: 'Terms' },
];

const AUTHOR_COUNT = AUTHORS.length;
const QUOTE_COUNT = AUTHORS.reduce((sum, author) => sum + author.quotes.length, 0);
const VERSION_COUNT = QUOTE_COUNT * 3;

const STATS = [
  { value: String(AUTHOR_COUNT).padStart(2, '0'), label: 'Authors' },
  { value: String(QUOTE_COUNT).padStart(2, '0'), label: 'Verified quotes' },
  { value: String(VERSION_COUNT).padStart(2, '0'), label: 'Votable versions' },
];

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export default function MoodScreen() {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(e) {
      if (isTypingTarget(e.target)) return;
      if (document.querySelector('dialog[open]')) return;

      const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      const isSlash = !e.metaKey && !e.ctrlKey && !e.altKey && e.key === '/';

      if (isCmdK || isSlash) {
        e.preventDefault();
        setSearchOpen(true);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[var(--paper)] px-3 py-4 sm:px-6 sm:py-8 flex flex-col justify-center">
      <div className="card mx-auto flex w-full max-w-[960px] flex-col overflow-hidden anim-fade">
        <header className="flex min-h-[56px] items-center justify-between gap-3 border-b border-[var(--edge)] bg-[var(--surface)] px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center text-[18px] font-extrabold tracking-[-0.03em] text-[var(--ink)]"
          >
            Vibeit
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search quotes and authors"
              className="field inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-3 text-[13px] font-medium text-[var(--ink-3)] hover:text-[var(--ink)]"
            >
              <span aria-hidden="true">Search&hellip;</span>
              <kbd className="kbd hidden sm:inline-block">&#8984;K</kbd>
            </button>
            <ThemeToggle />
          </div>
        </header>

        <main className="grid-paper flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-8 sm:py-10 md:px-12 md:py-12">
          <div className="mb-6 flex w-full max-w-[680px] items-center gap-3 sm:mb-7">
            <h1 className="text-[13px] font-semibold tracking-[0.01em] text-[var(--ink-3)] whitespace-nowrap">
              Pick a mood
            </h1>
            <span aria-hidden="true" className="h-px flex-1 bg-[var(--edge)]" />
            <span className="label hidden whitespace-nowrap sm:inline">Original vs Parody</span>
          </div>

          <div className="grid w-full max-w-[680px] grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
            {MOODS.map((item) => (
              <Link
                key={item.id}
                to={`/authors?mood=${item.id}`}
                className="card press group flex min-h-[200px] flex-col justify-between bg-[var(--surface)] p-6 text-left text-[var(--ink)] no-underline sm:p-7 md:min-h-[320px]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="label">{item.meta}</span>
                  <span
                    aria-hidden="true"
                    className="icon-box h-8 w-8 text-sm font-semibold group-hover:-rotate-6"
                  >
                    &rarr;
                  </span>
                </div>

                <div className="mt-10 md:mt-auto">
                  <h2 className="display text-[30px] text-[var(--ink)] sm:text-[34px]">
                    {item.title}
                  </h2>
                  <p className="mt-3 max-w-[26ch] text-[14px] leading-[1.45] text-[var(--ink-2)]">
                    {item.note}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <section
            aria-label="Library summary"
            className="bento-grid mt-6 w-full max-w-[680px] grid-cols-3"
          >
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="flex min-w-0 flex-col justify-center gap-0.5 px-3 py-3.5 sm:px-5 sm:py-4"
              >
                <span className="font-mono text-[20px] font-bold leading-none tracking-[-0.02em] text-[var(--ink)] tabular-nums sm:text-[24px]">
                  {stat.value}
                </span>
                <span className="mt-1 text-[11px] font-medium leading-tight text-[var(--ink-3)] sm:text-[12px]">
                  {stat.label}
                </span>
              </div>
            ))}
          </section>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="mt-4 hidden min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--r-sm)] px-2 text-[12px] text-[var(--ink-3)] hover:text-[var(--ink)] md:inline-flex"
          >
            <span>Press</span>
            <kbd className="kbd">&#8984;K</kbd>
            <span>or</span>
            <kbd className="kbd">/</kbd>
            <span>to jump to any quote</span>
          </button>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--edge)] bg-[var(--surface)] px-4 py-2 sm:px-6">
          <span className="text-[12px] text-[var(--ink-3)]">
            Two sides to the same mind.
          </span>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-1">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="inline-flex min-h-[44px] items-center rounded-[var(--r-sm)] px-3 text-[13px] font-medium text-[var(--ink-2)] hover:bg-[var(--hover)] hover:text-[var(--ink)]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </footer>
      </div>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} mood="motivate" />
    </div>
  );
}
