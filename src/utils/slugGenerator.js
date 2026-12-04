// src/utils/slugGenerator.js
/**
 * Generates SEO-friendly URL slugs from titles
 * Thin wrapper over the shared slug contract (src/lib/content-contract/slug.js).
 */

export { generateSlug } from '../lib/content-contract/slug.js';

import {
  generateSlug as contractGenerateSlug,
  ensureUniqueSlug as contractEnsureUniqueSlug,
  validateSlug as contractValidateSlug,
} from '../lib/content-contract/slug.js';

/**
 * Legacy signature kept for existing callers: findFunction(slug, excludeId) resolves truthy if taken.
 * Delegates to the shared contract (suffixes -2, -3 ...; never returns an invalid slug).
 */
export async function ensureUniqueSlug(baseSlug, findFunction, excludeId = null) {
  return contractEnsureUniqueSlug(baseSlug, async (slug) => Boolean(await findFunction(slug, excludeId)));
}

/** Boolean wrapper over the shared contract validator (Tamil letters allowed). */
export function validateSlug(slug) {
  return contractValidateSlug(slug).valid;
}

/**
 * Sanitizes user input for slug creation
 * @param {string} input 
 */
export function sanitizeForSlug(input) {
  if (!input) return '';
  
  return input
    .trim()
    .substring(0, 200) // Limit input length
    .replace(/[<>]/g, ''); // Remove potential XSS characters
}

/**
 * Returns a safe URL for a content item, using slug if available, otherwise _id.
 * @param {object} item - The content item (must have slug and _id fields)
 * @param {string} section - The section (e.g., 'blog', 'quill', 'devfolio', 'spotlight')
 * @returns {string} SEO-friendly URL
 */
export function getSafeUrl(item, section) {
  if (!item || !section) return '/';
  const identifier = item.slug || item._id;
  return `/${section}/${identifier}`;
}
/**
 * ASCII-only slug for models whose schema validator is /^[a-z0-9]+(?:-[a-z0-9]+)*$/
 * (TechBlog, Project). The shared generateSlug keeps Tamil letters, which those validators
 * reject, so a Tamil title made create fail with a 400. Returns '' when nothing ASCII is left;
 * callers then fall back to a generated slug. The title itself is never changed.
 */
export function generateAsciiSlug(title) {
  return contractGenerateSlug(title)
    .normalize('NFKD')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}
