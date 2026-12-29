import { AUTHORS } from '../data/authors.js';

export const VALID_VERSIONS = ['original', 'honest', 'funny'];

export const VERSION_LABELS = {
  original: 'Original',
  honest: 'Honest',
  funny: 'Funny',
};

export const ALL_QUOTES = AUTHORS.flatMap((author) =>
  author.quotes.map((quote, quoteIndex) => ({
    key: quote.id,
    quoteId: quote.id,
    author,
    authorId: author.id,
    quote,
    quoteIndex,
  }))
);

export const VALID_QUOTE_IDS = new Set(ALL_QUOTES.map((q) => q.quoteId));

const QUOTES_BY_ID = new Map(ALL_QUOTES.map((q) => [q.quoteId, q]));

export const savedKeyOf = (quoteId, version) => `${quoteId}:${version}`;

export function quoteHref(authorId, quoteIndex, version = 'original') {
  if (version === 'original') {
    return `/authors/${authorId}?mood=motivate&quote=${quoteIndex}`;
  }
  return `/authors/${authorId}?mood=demotivate&quote=${quoteIndex}&tone=${version}`;
}

export function parseSavedKey(savedKey) {
  if (typeof savedKey !== 'string') return null;
  const parts = savedKey.split(':');
  if (parts.length !== 2) return null;
  const [quoteId, version] = parts;
  if (!VALID_QUOTE_IDS.has(quoteId) || !VALID_VERSIONS.includes(version)) {
    return null;
  }
  const entry = QUOTES_BY_ID.get(quoteId);
  if (!entry) return null;
  return { quoteId, version, entry };
}

export function getDailyQuote(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const dateKey = `${year}-${month}-${day}`;

  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }

  const index = hash % ALL_QUOTES.length;
  return {
    ...ALL_QUOTES[index],
    dateLabel: `${month}-${day}`,
  };
}
