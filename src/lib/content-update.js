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

// ---------------------------------------------------------------------------------------------
// Explicit allowlists. Each editable field has a type; anything else in the payload is dropped
// (the editors echo the whole loaded document, so unknown/server fields are expected and harmless
// once removed). Type errors, operator keys and unsafe URLs are rejected with a field-specific message.

const S = { t: 'string' };
const URLV = { t: 'url' }; // '' or http(s) URL or site-relative "/path"
// Image fields: same, but a bare relative file name (legacy "cover.jpg") is tolerated so old records stay saveable.
const IMG = { t: 'img' };
const B = { t: 'boolean' };
const N = { t: 'number' };
const D = { t: 'date' };
const STRS = { t: 'array', of: S };
const ANY_ITEMS = { t: 'array', of: { t: 'plain' } }; // Mixed arrays (features, technologies): strings or flat objects
const obj = (fields) => ({ t: 'object', fields });

const SEO = obj({ canonicalUrl: URLV, ogTitle: S, ogDescription: S, twitterTitle: S, twitterDescription: S, structuredData: { t: 'plain' } });

export const EDITABLE = {
  techblog: {
    title: S, slug: S, subtitle: S, contentFormat: S, doc: { t: 'doc' }, content: S, excerpt: S,
    metaDescription: S, focusKeyword: S, category: S, tags: STRS, difficulty: S,
    author: obj({ name: S, email: S, bio: S }),
    images: obj({ small: IMG, medium: IMG, large: IMG, thumbnail: IMG, alt: S }),
    seo: SEO, featured: B, trending: B, status: S, publishedAt: D,
  },
  project: {
    title: S, slug: S, shortDescription: S, contentFormat: S, doc: { t: 'doc' }, longDescription: S,
    metaDescription: S, category: S, technologies: ANY_ITEMS, stack: STRS, achievement: S,
    stats: obj({ users: S, accuracy: S, schemes: S }),
    links: obj({ live: URLV, github: URLV, demo: URLV, documentation: URLV, blog: URLV }),
    images: obj({ small: IMG, medium: IMG, large: IMG, thumbnail: IMG, banner: IMG, featured: IMG, logo: IMG, gallery: { t: 'array', of: IMG } }),
    features: ANY_ITEMS, challenges: ANY_ITEMS,
    timeline: obj({ started: D, completed: D, duration: S, status: S }),
    metrics: obj({ users: N, downloads: N, stars: N, forks: N, commits: N, contributors: N }),
    seo: SEO, featured: B, trending: B, priority: N, tags: STRS, status: S, publishedAt: D,
  },
};

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
// `__proto__` is rejected too: JSON.parse makes it an own key, and mongoose < 8.25 can be polluted
// through it when casting updates (GHSA advisory on update casting).
const badKey = (k) => k.startsWith('$') || k.includes('.') || k === '__proto__';

export function isSafeContentUrl(v) {
  if (v === '') return true;
  if (typeof v !== 'string') return false;
  const s = v.trim();
  if (!s) return true;
  if (s.startsWith('/')) return !s.startsWith('//') && !s.includes('\\');
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function hasOperatorKeys(value, depth = 0) {
  if (depth > 20) return true;
  if (Array.isArray(value)) return value.some((v) => hasOperatorKeys(v, depth + 1));
  if (value && typeof value === 'object') {
    return Object.entries(value).some(([k, v]) => badKey(k) || hasOperatorKeys(v, depth + 1));
  }
  return false;
}

function check(spec, value, path) {
  if (value === null || value === undefined) return { ok: true, value };
  switch (spec.t) {
    case 'string':
      return typeof value === 'string' ? { ok: true, value } : { error: `${path} must be text` };
    case 'url':
      return isSafeContentUrl(value) ? { ok: true, value: value.trim() } : { error: `${path} must be a full http(s) URL` };
    case 'img': {
      if (typeof value !== 'string') return { error: `${path} must be an image URL` };
      const v = value.trim();
      const bareFile = /^[A-Za-z0-9][\w\-./]*$/.test(v) && !v.includes(':') && !v.includes('..');
      return isSafeContentUrl(v) || bareFile ? { ok: true, value: v } : { error: `${path} must be an http(s) image URL` };
    }
    case 'boolean':
      return typeof value === 'boolean' ? { ok: true, value } : { error: `${path} must be true or false` };
    case 'number': {
      if (value === '') return { ok: true, value: null };
      const n = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(n) ? { ok: true, value: n } : { error: `${path} must be a number` };
    }
    case 'date': {
      if (value === '') return { ok: true, value: null };
      const d = new Date(value);
      return (typeof value === 'string' || typeof value === 'number' || value instanceof Date) && !Number.isNaN(d.getTime())
        ? { ok: true, value: d } : { error: `${path} must be a date` };
    }
    case 'doc': // validated in depth by applyRichBody
      return isPlainObject(value) && !hasOperatorKeys(value) ? { ok: true, value } : { error: `${path} is not a valid document` };
    case 'plain':
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return { ok: true, value };
      return isPlainObject(value) && !hasOperatorKeys(value) && JSON.stringify(value).length <= 20000
        ? { ok: true, value } : { error: `${path} has an invalid item` };
    case 'array': {
      if (!Array.isArray(value)) return { error: `${path} must be a list` };
      if (value.length > 200) return { error: `${path} has too many items` };
      const out = [];
      for (let i = 0; i < value.length; i++) {
        const r = check(spec.of, value[i], `${path}[${i}]`);
        if (r.error) return r;
        out.push(r.value);
      }
      return { ok: true, value: out };
    }
    case 'object': {
      if (!isPlainObject(value)) return { error: `${path} must be an object` };
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        if (badKey(k)) return { error: `${path} has an invalid field name` };
        if (!spec.fields[k]) continue; // unknown nested field: dropped
        const r = check(spec.fields[k], v, `${path}.${k}`);
        if (r.error) return r;
        out[k] = r.value;
      }
      return { ok: true, value: out };
    }
    default:
      return { error: `${path} is not editable` };
  }
}

/**
 * Reduce an editor payload to the editable fields of `kind` ('techblog' | 'project').
 * Returns { data } with only allowlisted, type-checked fields, or { error } for a 400.
 */
export function sanitizeContentPayload(kind, payload) {
  const spec = EDITABLE[kind];
  if (!spec) throw new Error(`Unknown content kind: ${kind}`);
  if (!isPlainObject(payload)) return { error: 'Invalid request body' };
  const data = {};
  for (const [key, value] of Object.entries(payload)) {
    if (badKey(key)) return { error: 'Invalid field name' };
    if (!spec[key]) continue; // server-managed or unknown: never taken from the client
    const r = check(spec[key], value, key);
    if (r.error) return { error: r.error };
    data[key] = r.value;
  }
  return { data };
}
