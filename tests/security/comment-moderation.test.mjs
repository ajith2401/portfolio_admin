import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseModerationAction, parseModerationQuery, MAX_BULK_IDS } from '../../src/lib/comment-moderation.js';
import { buildSearchFilter } from '../../src/lib/admin-search.js';

const ID = 'a'.repeat(24);

test('moderation action accepts only known statuses and real ids', () => {
  assert.deepEqual(parseModerationAction({ ids: [ID, ID], status: 'approved' }), { ids: [ID], status: 'approved' });
  assert.ok(parseModerationAction({ ids: [ID], status: 'deleted' }).error);
  assert.ok(parseModerationAction({ ids: [ID], status: { $ne: 'x' } }).error);
  assert.ok(parseModerationAction({ ids: [{ $gt: '' }], status: 'approved' }).error);
  assert.ok(parseModerationAction({ ids: ['not-an-id'], status: 'approved' }).error);
  assert.ok(parseModerationAction({ ids: [], status: 'approved' }).error);
  assert.ok(parseModerationAction({ ids: Array(MAX_BULK_IDS + 1).fill(ID), status: 'rejected' }).error);
  assert.ok(parseModerationAction(null).error);
  assert.ok(parseModerationAction([ID]).error);
});

test('list query falls back to safe defaults', () => {
  const q = (s) => parseModerationQuery(new URLSearchParams(s));
  assert.equal(q('').status, 'pending');
  assert.equal(q('status=all').status, null);
  assert.equal(q('status[$ne]=x').status, 'pending');
  assert.equal(q('status=bogus').status, 'pending');
  assert.equal(q('parent=User').parent, null);
  assert.equal(q('parent=TechBlog').parent, 'TechBlog');
  assert.equal(q('page=-5&limit=99999').page, 1);
  assert.equal(q('page=-5&limit=99999').limit, 100);
});

test('comment search is escaped and covers name, email and text', () => {
  const f = buildSearchFilter('comment', 'அருமை.*');
  assert.deepEqual(f.$or.map((o) => Object.keys(o)[0]), ['name', 'email', 'comment']);
  assert.equal(f.$or[0].name.$regex, 'அருமை\\.\\*');
});

test('moderation route requires an editor/admin and checks origin on writes', () => {
  const src = readFileSync(new URL('../../src/app/api/comments/route.js', import.meta.url), 'utf8');
  const get = src.slice(src.indexOf('export async function GET'), src.indexOf('export async function PATCH'));
  const patch = src.slice(src.indexOf('export async function PATCH'));
  assert.match(get, /requireAuth\(request, \['admin', 'editor'\]\)/);
  assert.match(patch, /requireAuth\(request, \['admin', 'editor'\]\)/);
  assert.match(patch, /validateOrigin\(request\)/);
  assert.ok(patch.indexOf('parseModerationAction') < patch.indexOf('updateMany'));
  assert.doesNotMatch(src, /ipAddress/);
});
