import { useEffect, useState } from 'react';

const SIZE_STYLES = {
  sm: {
    meta: 'px-3 py-2.5',
    name: 'text-[14px]',
    sub: 'text-[11.5px]',
  },
  md: {
    meta: 'px-3 py-2.5 lg:px-4 lg:py-3',
    name: 'text-[15px] lg:text-[16px]',
    sub: 'text-[11.5px] lg:text-[12px]',
  },
  lg: {
    meta: 'px-4 py-3.5',
    name: 'text-[17px]',
    sub: 'text-[12.5px]',
  },
};

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

function parseDelayMs(delay) {
  const value = Number.parseFloat(delay);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return String(delay).trim().endsWith('ms') ? value : value * 1000;
}

function holdMs(pose) {
  return pose === 'center'
    ? 2600 + Math.random() * 1200
    : 1900 + Math.random() * 700;
}

export default function AuthorPortrait({
  author,
  size = 'md',
  selected = false,
  idleFloat = false,
  floatDelay = '0s',
  headDelay = '0s',
  className = '',
}) {
  const styles = SIZE_STYLES[size] ?? SIZE_STYLES.md;
  const [pose, setPose] = useState('center');
  const [blinking, setBlinking] = useState(false);

  const hasLookRight = Boolean(author?.portraitLookRight);
  const hasLookLeft = Boolean(author?.portraitLookLeft);
  const hasBlink = Boolean(author?.portraitBlink);

  useEffect(() => {
    setPose('center');
    setBlinking(false);

    if (prefersReducedMotion()) return undefined;

    const sequence = ['center'];
    if (hasLookRight) {
      sequence.push('lookRight');
      if (hasLookLeft) {
        sequence.push('center', 'lookLeft');
      }
    } else if (hasLookLeft) {
      sequence.push('lookLeft');
    }

    if (!hasBlink && sequence.length <= 1) return undefined;

    const timeouts = new Set();
    let cancelled = false;
    let stepIndex = 0;

    function schedule(fn, delay) {
      const id = window.setTimeout(() => {
        timeouts.delete(id);
        if (!cancelled) fn();
      }, delay);
      timeouts.add(id);
    }

    function advancePose() {
      const nextIndex = (stepIndex + 1) % sequence.length;
      const nextPose = sequence[nextIndex];

      if (hasBlink) {
        setBlinking(true);
        schedule(() => {
          setPose(nextPose);
          schedule(() => {
            setBlinking(false);
            stepIndex = nextIndex;
            schedule(runStep, holdMs(nextPose));
          }, 55);
        }, 75);
      } else {
        setPose(nextPose);
        stepIndex = nextIndex;
        schedule(runStep, holdMs(nextPose));
      }
    }

    function runStep() {
      if (document.hidden) {
        schedule(runStep, holdMs(sequence[stepIndex]));
        return;
      }

      const currentPose = sequence[stepIndex];

      if (sequence.length <= 1) {
        setBlinking(true);
        schedule(() => {
          setBlinking(false);
          schedule(runStep, 3200 + Math.random() * 3300);
        }, 130);
        return;
      }

      if (currentPose === 'center' && hasBlink && Math.random() < 0.3) {
        setBlinking(true);
        schedule(() => {
          setBlinking(false);
          schedule(advancePose, 1000 + Math.random() * 900);
        }, 130);
        return;
      }

      advancePose();
    }

    schedule(runStep, 1200 + parseDelayMs(headDelay));

    return () => {
      cancelled = true;
      timeouts.forEach((id) => window.clearTimeout(id));
      timeouts.clear();
    };
  }, [author?.id, hasLookRight, hasLookLeft, hasBlink, headDelay]);

  const card = (
    <div
      className={`card author-card-motion flex w-full flex-col overflow-hidden ${selected ? 'border-[var(--ink)]' : ''} ${className}`.trim()}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#b8b2a7]">
        <div className="author-portrait-inner relative h-full w-full">
          <img
            src={author.portrait}
            alt={author.portraitAlt ?? author.name}
            decoding="async"
            className="block h-full w-full object-cover object-top"
          />
          {author.portraitLookRight && (
            <img
              src={author.portraitLookRight}
              alt=""
              aria-hidden="true"
              decoding="async"
              className={`author-pose-layer absolute inset-0 block h-full w-full object-cover object-top ${
                pose === 'lookRight' ? 'is-active' : ''
              }`}
            />
          )}
          {author.portraitLookLeft && (
            <img
              src={author.portraitLookLeft}
              alt=""
              aria-hidden="true"
              decoding="async"
              className={`author-pose-layer absolute inset-0 block h-full w-full object-cover object-top ${
                pose === 'lookLeft' ? 'is-active' : ''
              }`}
            />
          )}
          {author.portraitBlink && (
            <img
              src={author.portraitBlink}
              alt=""
              aria-hidden="true"
              decoding="async"
              className={`author-blink-layer absolute inset-0 block h-full w-full object-cover object-top ${
                blinking ? 'is-blinking' : ''
              }`}
            />
          )}
        </div>
      </div>

      <div className={`min-w-0 border-t border-[var(--edge)] bg-[var(--surface)] ${styles.meta}`}>
        <p className={`font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)] [overflow-wrap:break-word] ${styles.name}`}>
          {author.name}
        </p>
        <p className={`mt-0.5 font-medium leading-snug text-[var(--ink-3)] ${styles.sub}`}>
          {author.shortRole} · <span className="tabular-nums">{author.era}</span>
        </p>
      </div>
    </div>
  );

  if (!idleFloat) return card;

  return (
    <div className="author-float-wrap h-full w-full">
      <div className="author-float h-full w-full" style={{ '--float-delay': floatDelay }}>
        {card}
      </div>
    </div>
  );
}
