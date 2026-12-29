import { Link } from 'react-router';
import { sanitizeUrl } from '../lib/markdown.js';

function renderInlines(inlines = []) {
  return inlines.map((token, index) => {
    switch (token.type) {
      case 'strong':
        return (
          <strong key={index} className="font-bold text-[var(--ink)]">
            {token.value}
          </strong>
        );
      case 'em':
        return (
          <em key={index} className="italic">
            {token.value}
          </em>
        );
      case 'code':
        return (
          <code
            key={index}
            className="rounded-[var(--r-xs)] border border-[var(--edge)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[0.9em] text-[var(--ink)]"
          >
            {token.value}
          </code>
        );
      case 'link': {
        const safeHref = sanitizeUrl(token.href);
        if (!safeHref) return token.label;
        const linkClass =
          'font-semibold text-[var(--ink)] underline decoration-[var(--edge-strong)] underline-offset-2 hover:decoration-[var(--ink)]';
        return safeHref.startsWith('/') ? (
          <Link key={index} to={safeHref} className={linkClass}>
            {token.label}
          </Link>
        ) : (
          <a
            key={index}
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            {token.label}
          </a>
        );
      }
      default:
        return token.value;
    }
  });
}

export default function MarkdownView({ blocks = [] }) {
  return (
    <div className="flex flex-col gap-4 [overflow-wrap:anywhere]">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading':
            if (block.level === 1) {
              return (
                <h1
                  key={index}
                  className="text-[26px] leading-[1.1] font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-[30px]"
                >
                  {renderInlines(block.inlines)}
                </h1>
              );
            }
            if (block.level === 2) {
              return (
                <h2
                  key={index}
                  className="pt-2 text-[20px] leading-[1.2] font-extrabold tracking-[-0.025em] text-[var(--ink)] sm:text-[22px]"
                >
                  {renderInlines(block.inlines)}
                </h2>
              );
            }
            return (
              <h3
                key={index}
                className="pt-1 text-[17px] leading-[1.25] font-bold tracking-[-0.015em] text-[var(--ink)]"
              >
                {renderInlines(block.inlines)}
              </h3>
            );
          case 'blockquote':
            return (
              <blockquote
                key={index}
                className="m-0 border-s-2 border-[var(--edge-strong)] ps-4 text-[15px] italic leading-relaxed text-[var(--ink-2)]"
              >
                {renderInlines(block.inlines)}
              </blockquote>
            );
          case 'ul':
            return (
              <ul
                key={index}
                className="list-disc space-y-1.5 ps-5 text-[15px] leading-relaxed text-[var(--ink-2)]"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInlines(item)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol
                key={index}
                className="list-decimal space-y-1.5 ps-5 text-[15px] leading-relaxed text-[var(--ink-2)]"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInlines(item)}</li>
                ))}
              </ol>
            );
          default:
            return (
              <p key={index} className="text-[15px] leading-[1.68] text-[var(--ink-2)]">
                {renderInlines(block.inlines)}
              </p>
            );
        }
      })}
    </div>
  );
}
