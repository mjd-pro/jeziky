#!/usr/bin/env node
// Removes vocabulary items that repeat an earlier unit's item (same target text and part of speech).
// The first occurrence (lowest level, then order) stays. Existing published units (listed in KEEP) are never edited,
// so learners' progress on them is untouched; only the newer unit loses its copy.
// Usage: node scripts/dedupe-pack.mjs <packId> [--write]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [packId, flag] = process.argv.slice(2);
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'packs', packId, 'units');
const units = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ f, u: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }))
  .sort((a, b) => (a.u.level === b.u.level ? a.u.order - b.u.order : a.u.level < b.u.level ? -1 : 1));

const key = (it) => `${it.t.trim().toLowerCase().replace(/[.!?]+$/, '')}|${it.pos}`;
// units already shipped to learners (v0.1): never edited
const KEEP = packId === 'cs-sl' ? /^a[12]-/ : null;
const seen = new Map();
let removed = 0;
for (const { f, u } of units) {
  const before = u.items.length;
  u.items = u.items.filter((it) => {
    const k = key(it);
    if (seen.has(k) && !(KEEP && KEEP.test(u.id))) return false;
    seen.set(k, u.id);
    return true;
  });
  const gone = before - u.items.length;
  if (gone) {
    removed += gone;
    console.log(`${u.id}: -${gone} → ${u.items.length}${u.items.length < 36 ? '  (below 36)' : ''}`);
    if (flag === '--write') fs.writeFileSync(path.join(dir, f), JSON.stringify(u, null, 2) + '\n');
  }
}
console.log(`${packId}: ${removed} duplicates ${flag === '--write' ? 'removed' : 'found (dry run)'}`);
