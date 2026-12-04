// Bounded substring search for the CMS lists (writings, tech blog, projects).
//
// Why not $text: Mongo's text index matches whole stemmed words only, so a partial word or
// any Tamil substring ("தமி" in "தமிழ்") found nothing. This builds a case-insensitive
// regex over a few short fields instead, kept cheap by:
//   - escaping every metacharacter (the input is always a literal; no user-built patterns),
//   - capping the query at MAX_QUERY_CHARS code points,
//   - a fixed, small field list per collection (bodies included: the old text index covered
//     them, and the collections are small: a few thousand writings of a few KB each),
//   - a server-side time limit (SEARCH_MAX_TIME_MS) on the find and the count.
// The query is NFC-normalised so composed and decomposed Tamil input match the (NFC) stored text.
// Stored text is never modified.

export const MAX_QUERY_CHARS = 100;
export const SEARCH_MAX_TIME_MS = 3000;

export const SEARCH_FIELDS = {
  writing: ['title', 'slug', 'excerpt', 'tags', 'body'],
  techblog: ['title', 'subtitle', 'excerpt', 'tags', 'slug', 'content'],
  project: ['title', 'shortDescription', 'technologies', 'stack', 'tags', 'slug', 'longDescription'],
  comment: ['name', 'email', 'comment'],
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');

/** Normalise raw user input: NFC, collapse whitespace, strip control chars, cap length. '' if nothing left. */
export function normalizeSearchQuery(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, MAX_QUERY_CHARS).join('').trim();
}

/** Mongo filter for `raw` over the kind's fields, or null when there is nothing to search. */
export function buildSearchFilter(kind, raw) {
  const fields = SEARCH_FIELDS[kind];
  if (!fields) throw new Error(`Unknown search kind: ${kind}`);
  const q = normalizeSearchQuery(raw);
  if (!q) return null;
  const pattern = escapeRegex(q);
  return { $or: fields.map((f) => ({ [f]: { $regex: pattern, $options: 'i' } })) };
}

/** Merge a search filter into an existing query without clobbering another $or. */
export function withSearch(query, filter) {
  if (!filter) return query;
  if (query.$or) return { $and: [query, filter] };
  return { ...query, ...filter };
}
