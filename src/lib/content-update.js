// Shared rules for Tech Blog and Project create/update payloads coming from the CMS editors.

// Fields the server owns. An editor payload may echo them back (the editor loads the whole
// document), but they are never taken from the client.
const SERVER_MANAGED = [
  '_id', '__v', 'createdAt', 'updatedAt', 'lastModified', 'shortCode', 'slugHistory',
  'performance', 'averageRating', 'totalRatings', 'ratings', 'readTime', 'wordCount',
];

export const EDITABLE_STATUSES = ['draft', 'published', 'archived'];

export function stripServerManaged(data) {
  if (!data || typeof data !== 'object') return data;
  for (const key of Object.keys(data)) {
    // The payload goes into `$set`: a dotted key ("links.demo", "performance.views") or an operator
    // key would reach nested fields past these checks, so only plain top-level fields are accepted.
    if (key.startsWith('$') || key.includes('.') || SERVER_MANAGED.includes(key)) delete data[key];
  }
  return data;
}

/**
 * Update-time status handling. findByIdAndUpdate skips the model's pre('save') hook, so the
 * "first publish sets publishedAt" rule is applied here. Returns an error string for a bad status.
 */
export function applyStatusOnUpdate(data, existing) {
  if (data.status === undefined) return null;
  if (!EDITABLE_STATUSES.includes(data.status)) return 'Invalid status';
  if (data.status === 'published' && !existing?.publishedAt && !data.publishedAt) {
    data.publishedAt = new Date();
  }
  return null;
}

/** Project links must be empty or plain http(s) URLs, so a "javascript:" link can never be stored. */
export function validateProjectLinks(links) {
  if (links == null) return null;
  if (typeof links !== 'object' || Array.isArray(links)) return 'Invalid links';
  for (const [key, value] of Object.entries(links)) {
    if (value == null || value === '') continue;
    if (typeof value !== 'string') return `Invalid ${key} link`;
    const v = value.trim();
    if (!v) continue;
    let url;
    try {
      url = new URL(v);
    } catch {
      return `The ${key} link must be a full http(s) URL`;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return `The ${key} link must be a full http(s) URL`;
    }
  }
  return null;
}
