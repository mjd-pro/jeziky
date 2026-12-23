import type { Pack, PackMeta, Resource, Unit } from '../core/types';

// Every pack lives in src/packs/<id>/units/*.json (+ optional resources.json). Adding a pair = a folder + a meta.
const unitMods = import.meta.glob<Unit>('./*/units/*.json', { eager: true, import: 'default' });
const resourceMods = import.meta.glob<{ resources: Resource[] }>('./*/resources.json', { eager: true, import: 'default' });

const NAMES = {
  cs: { cs: 'čeština', sl: 'češčina', en: 'Czech' },
  sl: { cs: 'slovinština', sl: 'slovenščina', en: 'Slovenian' },
  en: { cs: 'angličtina', sl: 'angleščina', en: 'English' },
  pl: { cs: 'polština', sl: 'poljščina', en: 'Polish' },
};

export const PACK_METAS: PackMeta[] = [
  {
    id: 'cs-sl',
    source: 'cs',
    target: 'sl',
    sourceName: NAMES.cs,
    targetName: NAMES.sl,
    ttsTarget: 'sl-SI',
    ttsSource: 'cs-CZ',
    sample: 'Dober dan! Kako ste? Danes je lep dan.',
    available: true,
  },
  {
    id: 'cs-en',
    source: 'cs',
    target: 'en',
    sourceName: NAMES.cs,
    targetName: NAMES.en,
    ttsTarget: 'en-GB',
    ttsSource: 'cs-CZ',
    sample: 'Hello! How are you? It is a lovely day today.',
    available: true,
  },
  {
    id: 'en-cs',
    source: 'en',
    target: 'cs',
    sourceName: NAMES.en,
    targetName: NAMES.cs,
    ttsTarget: 'cs-CZ',
    ttsSource: 'en-GB',
    sample: 'Dobrý den! Jak se máte? Dnes je hezký den.',
    available: true,
  },
  {
    id: 'sl-pl',
    source: 'sl',
    target: 'pl',
    sourceName: NAMES.sl,
    targetName: NAMES.pl,
    ttsTarget: 'pl-PL',
    ttsSource: 'sl-SI',
    sample: 'Dzień dobry! Jak się masz?',
    available: false,
  },
  {
    id: 'sl-cs',
    source: 'sl',
    target: 'cs',
    sourceName: NAMES.sl,
    targetName: NAMES.cs,
    ttsTarget: 'cs-CZ',
    ttsSource: 'sl-SI',
    sample: 'Dobrý den! Jak se máte?',
    available: false,
  },
];

function build(meta: PackMeta, units: Unit[], resources: Resource[]): Pack {
  const sorted = [...units].sort((a, b) => a.order - b.order || a.level.localeCompare(b.level));
  // units sort by level first, then order
  sorted.sort((a, b) => (a.level === b.level ? a.order - b.order : a.level < b.level ? -1 : 1));
  const itemById = new Map();
  const unitOfItem = new Map();
  for (const u of sorted)
    for (const it of u.items) {
      itemById.set(it.id, it);
      unitOfItem.set(it.id, u);
    }
  return { meta, units: sorted, resources, itemById, unitOfItem };
}

/** Units of one pack from the glob, keyed by folder name. */
function unitsOf(id: string): Unit[] {
  const prefix = `./${id}/units/`;
  return Object.entries(unitMods)
    .filter(([path]) => path.startsWith(prefix))
    .map(([, u]) => u);
}

const cache = new Map<string, Pack>();

export function getPack(id: string): Pack | undefined {
  if (cache.has(id)) return cache.get(id);
  const meta = PACK_METAS.find((m) => m.id === id);
  if (!meta || !meta.available) return undefined;
  const units = unitsOf(id);
  if (!units.length) return undefined;
  const p = build(meta, units, resourceMods[`./${id}/resources.json`]?.resources ?? []);
  cache.set(id, p);
  return p;
}

/** For tests (node, no import.meta.glob): build a pack from raw data. */
export function buildPack(meta: PackMeta, units: Unit[], resources: Resource[]): Pack {
  return build(meta, units, resources);
}
