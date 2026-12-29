import { useEffect, useRef, useState } from 'react';
import { canvasToBlob, renderShareCard, shareFilename } from '../lib/shareCard.js';

export default function ShareModal({
  open,
  onClose,
  author,
  quoteId,
  version,
  text,
  subLabel,
  isParody,
  isDark,
}) {
  const dialogRef = useRef(null);
  const canvasRef = useRef(null);
  const openerRef = useRef(null);
  const [format, setFormat] = useState('png');
  const [rendering, setRendering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setFeedback('');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open || !author || !canvasRef.current) return undefined;

    let cancelled = false;
    setRendering(true);
    setFeedback('');

    renderShareCard(canvasRef.current, {
      author,
      text,
      subLabel,
      isParody,
      isDark,
    })
      .catch(() => {
        if (!cancelled) {
          setFeedback('Could not render preview card. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRendering(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, author, text, subLabel, isParody, isDark]);

  useEffect(() => {
    if (!open) return;

    if (
      typeof navigator === 'undefined' ||
      typeof navigator.share !== 'function' ||
      typeof navigator.canShare !== 'function' ||
      typeof File !== 'function'
    ) {
      setCanNativeShare(false);
      return;
    }

    try {
      const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
      const ext = format === 'jpeg' ? 'jpg' : 'png';
      const probe = new File([new Uint8Array([0])], `probe.${ext}`, { type: mime });
      setCanNativeShare(navigator.canShare({ files: [probe] }));
    } catch {
      setCanNativeShare(false);
    }
  }, [open, format]);

  function handleDialogClose() {
    const opener = openerRef.current;
    openerRef.current = null;
    if (open) {
      onClose?.();
    }
    if (opener && opener.isConnected && !opener.closest('[inert]') && opener.offsetParent !== null) {
      opener.focus({ preventScroll: true });
    }
  }

  async function handleDownload() {
    if (!canvasRef.current || rendering || busy || !author) return;

    setBusy(true);
    setFeedback('');
    try {
      const blob = await canvasToBlob(canvasRef.current, format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = shareFilename(author.id, quoteId, format);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setFeedback(`Downloaded ${format.toUpperCase()}.`);
    } catch {
      setFeedback(`Could not export ${format.toUpperCase()}. Please try again.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleNativeShare() {
    if (!canvasRef.current || rendering || busy || !author || !canNativeShare) return;

    setBusy(true);
    setFeedback('');
    try {
      const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
      const blob = await canvasToBlob(canvasRef.current, format);
      const file = new File([blob], shareFilename(author.id, quoteId, format), { type: mime });

      if (!navigator.canShare({ files: [file] })) {
        setCanNativeShare(false);
        setFeedback("Device share isn't available for this file — use Download above.");
        return;
      }

      await navigator.share({
        files: [file],
        title: `${author.name} — Vibeit`,
        text: isParody ? `${text} — ${subLabel}` : `${text} — ${author.name}`,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setFeedback('Could not open the device share menu. Use Download above.');
      }
    } finally {
      setBusy(false);
    }
  }

  const label = format === 'jpeg' ? 'JPEG' : 'PNG';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="share-dialog-title"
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
      className="card fixed inset-0 m-auto max-h-[calc(100dvh-24px)] w-[min(460px,calc(100vw-24px))] overflow-y-auto p-4 text-[var(--ink)] shadow-[var(--sh-xl)] sm:p-6"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <h2
              id="share-dialog-title"
              className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--ink)]"
            >
              Share card
            </h2>
            {version && (
              <span className="rounded-[var(--r-xs)] border border-[var(--edge)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--ink-3)]">
                {version}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="Close share dialog"
            className="tactile inline-flex size-11 min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--r-sm)]"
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

        <div className="flex flex-col items-center gap-2">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={author ? `Share card preview for ${author.name}: ${text}` : 'Share card preview'}
            className="mx-auto block aspect-[4/5] w-full max-w-[320px] rounded-[var(--r)] border border-[var(--edge)] shadow-[var(--sh-sm)]"
          />
          <p className="m-0 text-center text-[12px] font-medium text-[var(--ink-3)]">
            Matches your current {isDark ? 'dark' : 'light'} theme.
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 border-t border-[var(--line-soft)] pt-4">
          <div
            role="group"
            aria-label="Image format"
            className="inline-flex items-center gap-1 rounded-[var(--r)] border border-[var(--edge)] bg-[var(--surface-2)] p-1"
          >
            <button
              type="button"
              aria-pressed={format === 'png'}
              onClick={() => {
                setFormat('png');
                setFeedback('');
              }}
              className={`inline-flex min-h-[44px] min-w-[76px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-3.5 text-[13px] font-semibold transition-colors ${
                format === 'png'
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              PNG
            </button>
            <button
              type="button"
              aria-pressed={format === 'jpeg'}
              onClick={() => {
                setFormat('jpeg');
                setFeedback('');
              }}
              className={`inline-flex min-h-[44px] min-w-[76px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-3.5 text-[13px] font-semibold transition-colors ${
                format === 'jpeg'
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              JPEG
            </button>
          </div>

          <div className="flex w-full flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={rendering || busy || !author}
              className="btn btn-primary min-h-[44px] flex-1 px-4 sm:flex-none"
            >
              {busy ? 'Preparing…' : `Download ${label}`}
            </button>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                disabled={rendering || busy || !author}
                className="btn btn-secondary min-h-[44px] flex-1 px-4 sm:flex-none"
              >
                Share
              </button>
            )}
          </div>

          {!canNativeShare && (
            <p className="m-0 text-center text-[12px] text-[var(--ink-3)]">
              Device share isn&apos;t available in this browser — use Download above.
            </p>
          )}

          {feedback && (
            <p role="status" aria-live="polite" className="m-0 text-center text-[12.5px] font-medium text-[var(--ink-2)]">
              {feedback}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
