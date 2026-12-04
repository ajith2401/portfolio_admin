import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripServerManaged, applyStatusOnUpdate, validateProjectLinks } from '../../src/lib/content-update.js';
import { getClientIp } from '../../src/lib/rateLimit.js';

test('stripServerManaged drops server-owned fields and keeps editable ones', () => {
  const d = stripServerManaged({ title: 'T', status: 'draft', _id: 'x', createdAt: 1, performance: { views: 9 }, averageRating: 5, ratings: [], readTime: 1 });
  assert.deepEqual(d, { title: 'T', status: 'draft' });
});

test('stripServerManaged drops dotted and operator keys that would bypass checks in $set', () => {
  const d = stripServerManaged({ title: 'T', 'links.demo': 'javascript:alert(1)', 'performance.views': 9, $inc: { x: 1 }, links: { github: 'https://a.test' } });
  assert.deepEqual(d, { title: 'T', links: { github: 'https://a.test' } });
});

test('applyStatusOnUpdate sets publishedAt on first publish only', () => {
  const a = { status: 'published' };
  assert.equal(applyStatusOnUpdate(a, { publishedAt: null }), null);
  assert.ok(a.publishedAt instanceof Date);
  const earlier = new Date('2024-01-01');
  const b = { status: 'published' };
  applyStatusOnUpdate(b, { publishedAt: earlier });
  assert.equal(b.publishedAt, undefined); // keeps the original date
  assert.equal(applyStatusOnUpdate({ status: 'archived' }, {}), null);
  assert.equal(applyStatusOnUpdate({ status: 'live' }, {}), 'Invalid status');
  assert.equal(applyStatusOnUpdate({ title: 'x' }, {}), null);
});

test('validateProjectLinks accepts http(s) and empty, rejects script URLs', () => {
  assert.equal(validateProjectLinks(undefined), null);
  assert.equal(validateProjectLinks({ github: 'https://github.com/a/b', live: '', demo: null }), null);
  assert.match(validateProjectLinks({ demo: 'javascript:alert(1)' }), /demo/);
  assert.match(validateProjectLinks({ live: 'data:text/html,x' }), /live/);
  assert.match(validateProjectLinks({ live: 'example.com' }), /live/);
  assert.equal(validateProjectLinks(['x']), 'Invalid links');
});

test('getClientIp prefers platform headers over a client-supplied X-Forwarded-For', () => {
  const req = (h) => new Request('https://admin.test/api/auth/login', { headers: h });
  assert.equal(getClientIp(req({ 'x-forwarded-for': '6.6.6.6', 'x-real-ip': '1.2.3.4' })), '1.2.3.4');
  assert.equal(getClientIp(req({ 'x-forwarded-for': '6.6.6.6', 'x-vercel-forwarded-for': '5.5.5.5' })), '5.5.5.5');
  assert.equal(getClientIp(req({ 'x-forwarded-for': '9.9.9.9, 10.0.0.1' })), '9.9.9.9');
});
