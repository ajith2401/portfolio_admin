import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSearchFilter, normalizeSearchQuery, withSearch, MAX_QUERY_CHARS } from '../../src/lib/admin-search.js';

const re = (f) => new RegExp(f.$or[0].title.$regex, f.$or[0].title.$options);

test('partial and Tamil substrings match; matching is literal', () => {
  assert.ok(re(buildSearchFilter('writing', 'தமி')).test('தமிழ் கவிதை'));
  assert.ok(re(buildSearchFilter('techblog', 'hook')).test('React Hooks guide'));
  assert.ok(re(buildSearchFilter('project', 'NEXT')).test('my next.js app'));
  assert.ok(!re(buildSearchFilter('project', 'a.c')).test('abc')); // "." is literal
  assert.ok(re(buildSearchFilter('project', 'a.c')).test('a.c'));
});

test('NFC normalisation: decomposed input matches composed stored text; stored text untouched', () => {
  const stored = 'கொ'.normalize('NFC');        // U+0B95 U+0BCA
  const decomposed = 'கொ'.normalize('NFD');    // U+0B95 U+0BC6 U+0BBE
  assert.notEqual(stored, decomposed);
  assert.equal(normalizeSearchQuery(decomposed), stored);
  assert.ok(re(buildSearchFilter('writing', decomposed)).test('கொடி'));
});

test('every regex metacharacter is escaped (no ReDoS / injected patterns)', () => {
  for (const evil of ['(a+)+$', '.*', '[a-z]{1,99999}', '\\', '^$', '(?=x)', 'a|b']) {
    const f = buildSearchFilter('writing', evil);
    const r = re(f);
    assert.ok(r.test(`xx${evil}yy`), evil);
    assert.ok(!r.test('zzzz'), evil);
  }
});

test('length is capped by code points and blank input means no filter', () => {
  const long = 'த'.repeat(500);
  assert.equal(Array.from(normalizeSearchQuery(long)).length, MAX_QUERY_CHARS);
  assert.equal(buildSearchFilter('writing', '   '), null);
  assert.equal(buildSearchFilter('writing', undefined), null);
  assert.equal(buildSearchFilter('writing', ['x']), null);
  assert.equal(normalizeSearchQuery('a\u0000b\n  c'), 'a b c');
});

test('a fixed field list per kind; the rich-editor JSON (doc) is never regex-scanned', () => {
  for (const kind of ['writing', 'techblog', 'project']) {
    const fields = buildSearchFilter(kind, 'x').$or.map((o) => Object.keys(o)[0]);
    assert.ok(fields.includes('title'));
    assert.ok(!fields.includes('doc'), kind);
    assert.ok(fields.length <= 8, kind);
  }
});

test('withSearch keeps other filters and an existing $or', () => {
  const f = buildSearchFilter('techblog', 'x');
  assert.deepEqual(withSearch({ status: 'draft' }, null), { status: 'draft' });
  assert.equal(withSearch({ status: 'draft' }, f).status, 'draft');
  const both = withSearch({ $or: [{ a: 1 }] }, f);
  assert.equal(both.$and.length, 2);
});

test('list routes use the bounded search and a server time limit, not $text', () => {
  for (const f of ['writings/route.js', 'tech-blog/route.js', 'projects/route.js']) {
    const src = readFileSync(new URL(`../../src/app/api/${f}`, import.meta.url), 'utf8');
    const get = src.slice(src.indexOf('export async function GET'), src.indexOf('export async function POST'));
    assert.match(get, /buildSearchFilter\(/, f);
    assert.doesNotMatch(get, /\$text/, f);
    assert.match(get, /maxTimeMS/, f);
  }
});
