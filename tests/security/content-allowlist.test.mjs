import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sanitizeContentPayload, EDITABLE, isSafeContentUrl } from '../../src/lib/content-update.js';
import { validateImageMagicBytes, readValidatedImage } from '../../src/lib/image-validation.js';

test('allowlist keeps editor fields and silently drops server-managed / unknown ones', () => {
  const { data, error } = sanitizeContentPayload('techblog', {
    _id: 'x', __v: 3, createdAt: 'now', performance: { views: 99 }, averageRating: 5, ratings: [{ rating: 5 }],
    shortCode: 'abc', slugHistory: ['a'], readTime: 9, wordCount: 1, isAdmin: true, role: 'admin',
    title: 'தமிழ் தலைப்பு', content: 'body', tags: ['a', 'b'], status: 'draft',
    author: { name: 'A', email: 'a@b.c', role: 'x' }, images: { medium: 'https://res.cloudinary.com/x.jpg', public_id: 'z' },
  });
  assert.equal(error, undefined);
  assert.deepEqual(Object.keys(data).sort(), ['author', 'content', 'images', 'status', 'tags', 'title']);
  assert.equal(data.title, 'தமிழ் தலைப்பு'); // Tamil text passes through untouched
  assert.deepEqual(data.author, { name: 'A', email: 'a@b.c' });
  assert.deepEqual(data.images, { medium: 'https://res.cloudinary.com/x.jpg' });
});

test('operator and dotted keys are rejected at any depth', () => {
  assert.ok(sanitizeContentPayload('project', { $set: { featured: true } }).error);
  assert.ok(sanitizeContentPayload('project', { 'performance.views': 1 }).error);
  assert.ok(sanitizeContentPayload('project', { links: { $where: 'x' } }).error);
  assert.ok(sanitizeContentPayload('project', { features: [{ $gt: '' }] }).error);
  assert.ok(sanitizeContentPayload('project', { doc: { type: 'doc', content: [{ 'a.b': 1 }] } }).error);
  assert.ok(sanitizeContentPayload('project', { seo: { structuredData: { nested: { $ne: 1 } } } }).error);
});

test('__proto__ keys are rejected anywhere, including inside the rich doc (mongoose update-casting advisory)', () => {
  for (const kind of ['techblog', 'project']) {
    // JSON.parse creates an own "__proto__" property, which is what an attacker's request body would carry.
    const r = sanitizeContentPayload(kind, JSON.parse('{"doc":{"type":"doc","content":[{"type":"paragraph","__proto__":{"x":1}}]}}'));
    assert.ok(r.error, `${kind}: nested __proto__ in doc must be rejected`);
    assert.ok(sanitizeContentPayload(kind, JSON.parse('{"doc":{"type":"doc","__proto__":{"x":1}}}')).error);
    assert.ok(sanitizeContentPayload(kind, JSON.parse('{"__proto__":{"status":"published"}}')).error);
  }
  // An ordinary rich document is still accepted.
  const ok = sanitizeContentPayload('techblog', { doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'வணக்கம்' }] }] } });
  assert.equal(ok.error, undefined);
});

test('types are enforced (no objects where strings are expected)', () => {
  assert.ok(sanitizeContentPayload('techblog', { title: { $ne: '' } }).error);
  assert.ok(sanitizeContentPayload('techblog', { tags: 'a,b' }).error);
  assert.ok(sanitizeContentPayload('techblog', { tags: [{}] }).error);
  assert.ok(sanitizeContentPayload('project', { featured: 'yes' }).error);
  assert.ok(sanitizeContentPayload('project', { metrics: { stars: 'lots' } }).error);
  assert.ok(sanitizeContentPayload('project', { publishedAt: 'not a date' }).error);
  assert.ok(sanitizeContentPayload('project', null).error);
  assert.ok(sanitizeContentPayload('project', ['x']).error);
  assert.deepEqual(sanitizeContentPayload('project', { metrics: { stars: '12' } }).data, { metrics: { stars: 12 } });
});

test('every URL field rejects script, protocol-relative and backslash URLs', () => {
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', '//evil.test', '/\\evil.test', 'vbscript:x']) {
    assert.equal(isSafeContentUrl(bad), false, bad);
    assert.ok(sanitizeContentPayload('project', { links: { live: bad } }).error, bad);
    assert.ok(sanitizeContentPayload('project', { images: { gallery: [bad] } }).error, bad);
    assert.ok(sanitizeContentPayload('techblog', { images: { thumbnail: bad } }).error, bad);
    assert.ok(sanitizeContentPayload('techblog', { seo: { canonicalUrl: bad } }).error, bad);
  }
  for (const ok of ['', 'https://a.test/x', 'http://a.test', '/blog/x']) assert.equal(isSafeContentUrl(ok), true, ok);
});

test('allowlists cover every non-server-managed schema field (no silent data loss on $set)', () => {
  const serverManaged = new Set(['shortCode', 'performance', 'averageRating', 'totalRatings', 'ratings', 'readTime', 'wordCount', 'lastModified', 'timestamps']);
  for (const [kind, file] of [['techblog', 'techblog'], ['project', 'project']]) {
    const src = readFileSync(new URL(`../../src/models/${file}.model.js`, import.meta.url), 'utf8');
    const body = src.slice(src.indexOf('new mongoose.Schema({'));
    const keys = [...body.matchAll(/^ {2}([a-zA-Z]+):/gm)].map((m) => m[1]);
    for (const k of keys) {
      if (!serverManaged.has(k)) assert.ok(EDITABLE[kind][k], `${kind}.${k} missing from allowlist`);
    }
  }
});

test('image signature checks reject a renamed non-image', async () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.equal(validateImageMagicBytes(png, 'image/png'), true);
  assert.equal(validateImageMagicBytes(png, 'image/jpeg'), false);
  const html = new Blob(['<html><script>alert(1)</script></html>'], { type: 'image/png' });
  assert.match((await readValidatedImage(html)).error, /does not match/);
  const svg = new Blob(['<svg/>'], { type: 'image/svg+xml' });
  assert.match((await readValidatedImage(svg)).error, /Invalid image format/);
  const ok = await readValidatedImage(new Blob([png], { type: 'image/png' }));
  assert.match(ok.dataURI, /^data:image\/png;base64,/);
});

test('project PUT validates before any image side effect, and deletes old images only after the update', () => {
  const src = readFileSync(new URL('../../src/app/api/projects/[id]/route.js', import.meta.url), 'utf8');
  const put = src.slice(src.indexOf('export async function PUT'), src.indexOf('export async function DELETE'));
  const i = (s) => { const n = put.indexOf(s); assert.ok(n >= 0, s); return n; };
  assert.ok(i("sanitizeContentPayload('project'") < i('readValidatedImage('));
  assert.ok(i('applyRichBody(') < i('uploadImage('));
  assert.ok(i('uploadImage(') < i('findByIdAndUpdate('));
  assert.ok(i('findByIdAndUpdate(') < i('deleteOwnedImages('));
});

test('all tech-blog and project write routes use the allowlist', () => {
  for (const f of ['tech-blog/route.js', 'tech-blog/[id]/route.js', 'projects/route.js', 'projects/[id]/route.js']) {
    const src = readFileSync(new URL(`../../src/app/api/${f}`, import.meta.url), 'utf8');
    assert.match(src, /sanitizeContentPayload\('(techblog|project)'/, f);
  }
});

test('tech-blog/project slugs are ASCII so Tamil titles pass the model validator', async () => {
  const { generateAsciiSlug } = await import('../../src/utils/slugGenerator.js');
  const valid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  assert.equal(generateAsciiSlug('React தமிழ் Hooks'), 'react-hooks');
  assert.equal(generateAsciiSlug('தமிழ் மட்டும்'), ''); // caller falls back to a generated slug
  for (const t of ['Next.js 16 — guide', 'Café', 'a--b', 'தமிழ் 2026']) {
    const s = generateAsciiSlug(t);
    assert.ok(s === '' || valid.test(s), `${t} -> ${s}`);
  }
});
