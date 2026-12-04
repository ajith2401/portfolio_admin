// Shared checks for uploaded images: declared MIME type, size and file signature (magic bytes).
export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

/** True when the buffer's signature matches the declared image MIME type. */
export function validateImageMagicBytes(buffer, mimeType) {
  if (!buffer || buffer.length < 12) return false;
  const b = buffer;
  switch (mimeType) {
    case 'image/jpeg': return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'image/png': return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    case 'image/gif': return b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38;
    case 'image/webp':
      return b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46
        && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
    default: return false;
  }
}

/**
 * Validate an uploaded File/Blob without side effects.
 * Returns { dataURI } ready for uploadImage, or { error } (a 400 message).
 */
export async function readValidatedImage(file) {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) return { error: 'Invalid image format. Allowed: JPEG, PNG, WEBP, GIF' };
  if (file.size > MAX_IMAGE_SIZE) return { error: 'Image size exceeds maximum allowed 5MB limit' };
  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validateImageMagicBytes(buffer, file.type)) return { error: 'File content does not match its image type' };
  return { dataURI: `data:${file.type};base64,${buffer.toString('base64')}` };
}
