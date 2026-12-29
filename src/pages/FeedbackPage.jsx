import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase.js';
import AppShell from '../components/AppShell.jsx';

const MAX_NAME = 60;
const MAX_MESSAGE = 1000;
const COOLDOWN_MS = 30_000;
const LAST_SENT_KEY = 'vibeit_feedback_last_sent';

function readRemainingSeconds() {
  try {
    const raw = window.localStorage.getItem(LAST_SENT_KEY);
    if (!raw) return 0;
    const last = Number(raw);
    if (!Number.isFinite(last)) return 0;
    return Math.max(0, Math.ceil((last + COOLDOWN_MS - Date.now()) / 1000));
  } catch {
    return 0;
  }
}

function recordSentNow() {
  try {
    window.localStorage.setItem(LAST_SENT_KEY, String(Date.now()));
  } catch {
    // Ignore storage failures (private browsing / blocked storage).
  }
}

export default function FeedbackPage() {
  const [searchParams] = useSearchParams();
  const isAuthorPrefill = searchParams.get('prefill') === 'author';
  const messageRef = useRef(null);

  const [name, setName] = useState('');
  const [message, setMessage] = useState(() => (isAuthorPrefill ? 'Author suggestion: ' : ''));
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(supabaseConfigError ?? '');
  const [cooldownSec, setCooldownSec] = useState(() => readRemainingSeconds());

  useEffect(() => {
    if (!isAuthorPrefill) return;
    setMessage((prev) => (prev === '' ? 'Author suggestion: ' : prev));
    const el = messageRef.current;
    if (el) {
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }
  }, [isAuthorPrefill]);

  useEffect(() => {
    if (cooldownSec <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldownSec(readRemainingSeconds());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec > 0]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(false);
    setError('');

    const cleanName = name.trim();
    const cleanMessage = message.trim();

    if (!cleanMessage) {
      setError('Please write a message before sending.');
      return;
    }
    if (cleanMessage.length > MAX_MESSAGE) {
      setError(`Message must be ${MAX_MESSAGE} characters or fewer.`);
      return;
    }
    if (cleanName.length > MAX_NAME) {
      setError(`Name must be ${MAX_NAME} characters or fewer.`);
      return;
    }

    // Honeypot: silently succeed and skip database insert.
    if (website.trim() !== '') {
      setName('');
      setMessage('');
      setWebsite('');
      setSubmitted(true);
      return;
    }

    const wait = readRemainingSeconds();
    if (wait > 0) {
      setCooldownSec(wait);
      setError(`Please wait ${wait}s before sending another message.`);
      return;
    }

    if (supabaseConfigError) {
      setError(supabaseConfigError);
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError("Feedback isn't connected yet. Add Supabase keys to .env.local.");
      return;
    }

    setSending(true);
    try {
      const { error: insertError } = await supabase
        .from('feedback')
        .insert({ name: cleanName || null, message: cleanMessage });

      if (insertError) throw insertError;

      recordSentNow();
      setCooldownSec(Math.ceil(COOLDOWN_MS / 1000));
      setName('');
      setMessage('');
      setSubmitted(true);
    } catch (err) {
      if (err?.code === 'PGRST205' || err?.code === '42P01') {
        setError('Feedback table is missing. Run 002_feedback.sql in Supabase SQL Editor.');
      } else {
        setError('Could not send feedback right now. Please try again.');
      }
    } finally {
      setSending(false);
    }
  }

  const submitLabel = sending
    ? 'Sending…'
    : cooldownSec > 0
      ? `Wait ${cooldownSec}s`
      : 'Send feedback';

  return (
    <AppShell title="Feedback">
      <div className="mx-auto flex w-full max-w-[680px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex items-center gap-3">
          <h1 className="headline text-[22px] text-[var(--ink)] sm:text-[24px]">
            Feedback
          </h1>
          <span aria-hidden="true" className="h-px flex-1 bg-[var(--edge)]" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="card flex flex-col gap-5 p-5 sm:p-7">
          <p className="m-0 text-[14px] leading-[1.5] text-[var(--ink-2)]">
            Saved privately for the site owner only &mdash; never shown publicly.
          </p>

          {/* Honeypot field hidden from human users and assistive tech */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="feedback-website">Website</label>
            <input
              id="feedback-website"
              name="website"
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="feedback-name" className="text-[13px] font-semibold text-[var(--ink)]">
                Name <span className="font-normal text-[var(--ink-3)]">(optional)</span>
              </label>
              <span className="font-mono text-[12px] tabular-nums text-[var(--ink-3)]">
                {name.length} / {MAX_NAME}
              </span>
            </div>
            <input
              id="feedback-name"
              name="name"
              type="text"
              maxLength={MAX_NAME}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Anonymous"
              className="field min-h-[44px] w-full px-3.5 text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="feedback-message"
                className="text-[13px] font-semibold text-[var(--ink)]"
              >
                Message
              </label>
              <span className="font-mono text-[12px] tabular-nums text-[var(--ink-3)]">
                {message.length} / {MAX_MESSAGE}
              </span>
            </div>
            <textarea
              ref={messageRef}
              id="feedback-message"
              name="message"
              rows={6}
              maxLength={MAX_MESSAGE}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Suggest an author, flag a quote source, or share a note."
              className="field w-full resize-y px-3.5 py-3 text-[14px] leading-[1.5]"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="m-0 rounded-[var(--r-sm)] border border-[var(--edge-strong)] bg-[var(--surface-2)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--ink)]"
            >
              {error}
            </p>
          )}

          {submitted && (
            <p
              role="status"
              className="m-0 rounded-[var(--r-sm)] border border-[var(--edge-strong)] bg-[var(--surface-2)] px-3.5 py-2.5 text-[13px] text-[var(--ink)]"
            >
              Thanks &mdash; your feedback was received privately.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Link to="/" className="btn btn-secondary min-h-[44px]">
              &larr; Back to Vibeit
            </Link>
            <button
              type="submit"
              disabled={sending || cooldownSec > 0}
              className="btn btn-primary min-h-[44px] px-5"
            >
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
