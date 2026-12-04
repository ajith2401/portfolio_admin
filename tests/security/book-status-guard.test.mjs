// The Book model defaults `status` to 'published' (kept: changing it would also change how Mongoose
// hydrates legacy records that have no status field; see docs/CONTENT_COMPATIBILITY_2026-12-04.md).
// So every write path must set the status itself, and a new Book always starts as a draft.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : /\.(m?js|jsx)$/.test(e.name) ? [p] : [];
});

test('every Book.create / new Book / Book.insertMany sets status explicitly', () => {
  const offenders = [];
  let seen = 0;
  for (const file of [...walk('src'), ...(fs.existsSync('scripts') ? walk('scripts') : [])]) {
    const src = fs.readFileSync(file, 'utf8');
    for (const m of src.matchAll(/\b(Book\.create|new Book|Book\.insertMany)\s*\(/g)) {
      const line = src.slice(0, m.index).split('\n').length;
      const lineText = src.split('\n')[line - 1];
      if (/^\s*\/\//.test(lineText)) continue; // commented-out code
      seen += 1;
      const call = src.slice(m.index, m.index + 300);
      if (!/status\s*:\s*["']draft["']/.test(call)) offenders.push(`${file}:${line}`);
    }
  }
  assert.ok(seen >= 1, 'expected at least one Book create path');
  assert.deepEqual(offenders, [], 'Book writes must start as draft');
});

test('book payload status: absent stays absent (create defaults to draft); null, unknown and operators are rejected', async () => {
  const { buildBookChanges } = await import('../../src/lib/book-service.js');
  const base = { title: 'ZZ Book' };
  assert.equal('status' in buildBookChanges(base).changes, false);
  assert.equal(buildBookChanges({ ...base, status: 'published' }).changes.status, 'published'); // explicit publish is allowed
  for (const bad of [null, 'live', { $ne: 'draft' }, ['published']]) {
    assert.ok(buildBookChanges({ ...base, status: bad }).errors.length > 0, JSON.stringify(bad));
  }
});
