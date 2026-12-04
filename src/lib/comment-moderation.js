// Pure helpers for the comment moderation API (no database access), so they can be unit tested.
import mongoose from 'mongoose';

export const COMMENT_STATUSES = ['pending', 'approved', 'rejected'];
// The public site only accepts comments on these; the CMS also has a Project comments route.
export const COMMENT_PARENTS = ['Writing', 'TechBlog', 'Project'];
export const MAX_BULK_IDS = 100;
export const MODERATION_PAGE_SIZE = 20;

/** Parse list filters from the query string. Unknown values fall back to safe defaults. */
export function parseModerationQuery(searchParams) {
  const status = searchParams.get('status') || 'pending';
  const parent = searchParams.get('parent') || '';
  const page = Math.min(10000, Math.max(1, parseInt(searchParams.get('page'), 10) || 1));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit'), 10) || MODERATION_PAGE_SIZE));
  return {
    status: status === 'all' ? null : COMMENT_STATUSES.includes(status) ? status : 'pending',
    parent: COMMENT_PARENTS.includes(parent) ? parent : null,
    page,
    limit,
    search: searchParams.get('search') || '',
  };
}

/**
 * Validate a bulk moderation request body: { ids: string[], status: 'approved'|'rejected'|'pending' }.
 * Returns { ids, status } or { error }.
 */
export function parseModerationAction(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Invalid request body' };
  const { ids, status } = body;
  if (!COMMENT_STATUSES.includes(status)) return { error: `status must be one of: ${COMMENT_STATUSES.join(', ')}` };
  if (!Array.isArray(ids) || ids.length === 0) return { error: 'ids must be a non-empty array' };
  if (ids.length > MAX_BULK_IDS) return { error: `At most ${MAX_BULK_IDS} comments per request` };
  if (!ids.every((id) => typeof id === 'string' && mongoose.isValidObjectId(id) && /^[a-f0-9]{24}$/i.test(id))) {
    return { error: 'Every id must be a comment id' };
  }
  return { ids: [...new Set(ids)], status };
}
