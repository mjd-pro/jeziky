import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain ESM script without types
import { validatePack } from '../scripts/validate-pack.mjs';

const root = path.join(__dirname, '..', 'src', 'packs');
const packs = fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'units')));

describe('content packs', () => {
  it('finds the v0.2 packs', () => {
    expect(packs).toEqual(expect.arrayContaining(['cs-sl', 'cs-en', 'en-cs']));
  });
  for (const id of packs)
    it(`${id} has no content errors`, () => {
      const { errors } = validatePack(id) as { errors: string[] };
      expect(errors).toEqual([]);
    });
});
