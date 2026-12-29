const INLINE_PATTERN =
  /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;

export function sanitizeUrl(href) {
  if (typeof href !== 'string') return null;
  const trimmed = href.trim();
  if (!trimmed) return null;

  // Reject protocol-relative URLs (e.g. //evil.example or /\evil.example) while allowing site paths.
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') || trimmed.startsWith('/\\') ? null : trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return null;
  }

  return null;
}

export function parseFrontmatter(raw) {
  const normalized = String(raw ?? '').replace(/\r\n?/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { meta: {}, body: normalized };
  }

  const endIndex = normalized.indexOf('\n---', 4);
  if (endIndex === -1) {
    return { meta: {}, body: normalized };
  }

  const afterFence = normalized.slice(endIndex + 4);
  if (afterFence.length > 0 && !afterFence.startsWith('\n')) {
    return { meta: {}, body: normalized };
  }

  const meta = {};
  const headerLines = normalized.slice(4, endIndex).split('\n');
  for (const line of headerLines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;
    const key = line.slice(0, colonIndex).trim();
    if (!key) continue;
    let value = line.slice(colonIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    meta[key] = value;
  }

  return {
    meta,
    body: afterFence.startsWith('\n') ? afterFence.slice(1) : afterFence,
  };
}

function parseInlines(text) {
  const tokens = [];
  let lastIndex = 0;

  INLINE_PATTERN.lastIndex = 0;
  let match = INLINE_PATTERN.exec(text);
  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }

    if (match[1] !== undefined) {
      tokens.push({ type: 'code', value: match[1] });
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const safeHref = sanitizeUrl(match[3]);
      if (safeHref) {
        tokens.push({ type: 'link', label: match[2], href: safeHref });
      } else {
        tokens.push({ type: 'text', value: match[2] });
      }
    } else if (match[4] !== undefined) {
      tokens.push({ type: 'strong', value: match[4] });
    } else if (match[5] !== undefined) {
      tokens.push({ type: 'em', value: match[5] });
    }

    lastIndex = INLINE_PATTERN.lastIndex;
    match = INLINE_PATTERN.exec(text);
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

export function parseMarkdown(raw) {
  const { meta, body } = parseFrontmatter(raw);
  const lines = body.split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        inlines: parseInlines(headingMatch[2].trim()),
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const parts = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        parts.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({
        type: 'blockquote',
        inlines: parseInlines(parts.join(' ')),
      });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(parseInlines(lines[i].trim().replace(/^[-*]\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(parseInlines(lines[i].trim().replace(/^\d+\.\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paragraphParts = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        /^#{1,3}\s+/.test(current) ||
        current.startsWith('> ') ||
        /^[-*]\s+/.test(current) ||
        /^\d+\.\s+/.test(current)
      ) {
        break;
      }
      paragraphParts.push(current);
      i += 1;
    }
    blocks.push({
      type: 'paragraph',
      inlines: parseInlines(paragraphParts.join(' ')),
    });
  }

  return { meta, blocks };
}
