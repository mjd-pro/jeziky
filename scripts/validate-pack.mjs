#!/usr/bin/env node
// Validates content packs against docs/CONTENT-SPEC.md.
// Usage: node scripts/validate-pack.mjs [packId ...]   (no args = every pack folder)
// Exit code 1 when any error is found. Warnings never fail.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'packs');
const POS = new Set(['noun', 'verb', 'adj', 'adv', 'pron', 'num', 'prep', 'conj', 'part', 'interj', 'phrase']);
const LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

export function validateUnit(u, file, seen = new Set()) {
  const errors = [];
  const warnings = [];
  const E = (m) => errors.push(`${file}: ${m}`);
  const W = (m) => warnings.push(`${file}: ${m}`);
  const str = (v) => typeof v === 'string' && v.trim().length > 0;

  if (!/^(a1|a2|b1|b2|c1|c2)-\d\d$/.test(u.id ?? '')) E(`bad unit id "${u.id}"`);
  if (!LEVELS.has(u.level)) E(`bad level "${u.level}"`);
  else if (u.id && u.id.slice(0, 2).toUpperCase() !== u.level) E(`id ${u.id} does not match level ${u.level}`);
  if (typeof u.order !== 'number') E('order must be a number');
  if (!str(u.title?.t) || !str(u.title?.s)) E('title.t and title.s required');
  if (!str(u.intro)) E('intro required');

  const items = Array.isArray(u.items) ? u.items : (E('items missing'), []);
  if (items.length < 28 || items.length > 44) W(`${items.length} items (spec: 28–44)`);
  for (const it of items) {
    const where = `item ${it.id}`;
    if (!new RegExp(`^${u.id}-\\d{3}$`).test(it.id ?? '')) E(`${where}: bad id`);
    if (seen.has(it.id)) E(`${where}: duplicate id`);
    seen.add(it.id);
    if (it.kind !== 'word' && it.kind !== 'phrase') E(`${where}: kind must be word|phrase`);
    if (!str(it.t) || !str(it.s)) E(`${where}: t and s required`);
    if (!POS.has(it.pos)) E(`${where}: bad pos "${it.pos}"`);
    if (it.pos === 'noun' && !['m', 'f', 'n', 'pl', 'ma', 'mi', undefined].includes(it.g)) E(`${where}: bad g "${it.g}"`);
    if (it.pos === 'verb' && !str(it.forms)) W(`${where}: verb without forms`);
    if (it.alt !== undefined && !(Array.isArray(it.alt) && it.alt.every(str))) E(`${where}: alt must be a list of strings`);
    if (it.ex !== undefined && (!str(it.ex.t) || !str(it.ex.s))) E(`${where}: ex needs t and s`);
    if (it.kind === 'word' && !it.ex) W(`${where}: word without example`);
    if (it.ff !== undefined && (!str(it.ff.cs) || !str(it.ff.cs_means))) E(`${where}: ff needs cs and cs_means`);
  }

  const grammar = Array.isArray(u.grammar) ? u.grammar : (E('grammar missing'), []);
  if (grammar.length !== 2) W(`${grammar.length} grammar topics (spec: 2)`);
  grammar.forEach((g, gi) => {
    const where = `grammar ${g.id}`;
    if (g.id !== `${u.id}-g${gi + 1}`) E(`${where}: id should be ${u.id}-g${gi + 1}`);
    if (!str(g.title)) E(`${where}: title required`);
    if (!Array.isArray(g.body) || g.body.length === 0) E(`${where}: body required`);
    for (const b of g.body ?? []) {
      const keys = Object.keys(b);
      if (keys.length !== 1 || !['p', 'table', 'ex', 'tip'].includes(keys[0])) E(`${where}: bad body block ${JSON.stringify(b).slice(0, 60)}`);
      if (b.table && !(Array.isArray(b.table) && b.table.every((r) => Array.isArray(r) && r.every((c) => typeof c === 'string')))) E(`${where}: table must be string[][]`);
      if (b.ex && !(Array.isArray(b.ex) && b.ex.every((p) => Array.isArray(p) && p.length === 2 && p.every(str)))) E(`${where}: ex must be [t, s] pairs`);
    }
    const drills = Array.isArray(g.drills) ? g.drills : (E(`${where}: drills missing`), []);
    if (drills.length < 6 || drills.length > 8) W(`${where}: ${drills.length} drills (spec: 6–8)`);
    drills.forEach((d, di) => {
      const dw = `drill ${d.id}`;
      if (d.id !== `${g.id}-d${di + 1}`) E(`${dw}: id should be ${g.id}-d${di + 1}`);
      if (seen.has(d.id)) E(`${dw}: duplicate id`);
      seen.add(d.id);
      if (d.kind === 'choice' || d.kind === 'fill') {
        if (!str(d.prompt) || d.prompt.split('___').length !== 2) E(`${dw}: prompt needs exactly one ___`);
      }
      if (d.kind === 'choice') {
        if (!Array.isArray(d.options) || d.options.length < 2 || !d.options.every(str)) E(`${dw}: options`);
        else if (!Number.isInteger(d.answer) || d.answer < 0 || d.answer >= d.options.length) E(`${dw}: answer index out of range`);
        else if (new Set(d.options).size !== d.options.length) E(`${dw}: duplicate options`);
      } else if (d.kind === 'fill') {
        if (!Array.isArray(d.answers) || d.answers.length === 0 || !d.answers.every(str)) E(`${dw}: answers`);
      } else if (d.kind === 'order') {
        const norm = (s) => s.replace(/[.,!?;:¿¡«»"“”„]/g, '').trim().split(/\s+/).map((w) => w.toLowerCase()).sort().join(' ');
        if (!Array.isArray(d.words) || !str(d.answer)) E(`${dw}: words and answer required`);
        else if (norm(d.words.join(' ')) !== norm(d.answer)) E(`${dw}: words do not match answer`);
      } else E(`${dw}: bad kind "${d.kind}"`);
    });
  });

  const reading = Array.isArray(u.reading) ? u.reading : (E('reading missing'), []);
  if (reading.length !== 2) W(`${reading.length} readings (spec: 2)`);
  reading.forEach((r, ri) => {
    const where = `reading ${r.id}`;
    if (r.id !== `${u.id}-r${ri + 1}`) E(`${where}: id should be ${u.id}-r${ri + 1}`);
    if (!str(r.title) || !str(r.text) || !str(r.translation)) E(`${where}: title, text, translation required`);
    if (!Array.isArray(r.glossary) || !r.glossary.every((x) => str(x.t) && str(x.s))) E(`${where}: glossary`);
    const qs = Array.isArray(r.questions) ? r.questions : [];
    if (qs.length < 3 || qs.length > 4) W(`${where}: ${qs.length} questions (spec: 3–4)`);
    for (const q of qs)
      if (!str(q.q) || !Array.isArray(q.options) || !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length)
        E(`${where}: bad question "${q.q}"`);
  });

  const speaking = Array.isArray(u.speaking) ? u.speaking : (E('speaking missing'), []);
  if (speaking.length !== 3) W(`${speaking.length} speaking tasks (spec: 3)`);
  speaking.forEach((s, si) => {
    if (s.id !== `${u.id}-s${si + 1}`) E(`speaking ${s.id}: id should be ${u.id}-s${si + 1}`);
    if (!str(s.task) || !str(s.model) || !Array.isArray(s.useful)) E(`speaking ${s.id}: task, useful, model required`);
  });
  return { errors, warnings };
}

export function validatePack(packId) {
  const dir = path.join(root, packId, 'units');
  const errors = [];
  const warnings = [];
  const seen = new Set();
  const orders = new Map();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    let u;
    try {
      u = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    } catch (e) {
      errors.push(`${packId}/${f}: invalid JSON (${e.message})`);
      continue;
    }
    if (u.id + '.json' !== f) errors.push(`${packId}/${f}: file name does not match id ${u.id}`);
    const key = `${u.level}:${u.order}`;
    if (orders.has(key)) errors.push(`${packId}/${f}: order ${u.order} also used by ${orders.get(key)}`);
    orders.set(key, f);
    const r = validateUnit(u, `${packId}/${f}`, seen);
    errors.push(...r.errors);
    warnings.push(...r.warnings);
  }
  return { errors, warnings };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const ids = process.argv.slice(2).length
    ? process.argv.slice(2)
    : fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'units')));
  let bad = 0;
  for (const id of ids) {
    const { errors, warnings } = validatePack(id);
    const n = fs.readdirSync(path.join(root, id, 'units')).length;
    console.log(`${id}: ${n} units, ${errors.length} errors, ${warnings.length} warnings`);
    for (const e of errors) console.log('  ERROR ' + e);
    for (const w of warnings.slice(0, 15)) console.log('  warn  ' + w);
    if (warnings.length > 15) console.log(`  … ${warnings.length - 15} more warnings`);
    bad += errors.length;
  }
  process.exit(bad ? 1 : 0);
}
