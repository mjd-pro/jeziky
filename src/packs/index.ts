import type { Pack, PackMeta, Resource, Unit } from '../core/types';

const csSlUnits = import.meta.glob<Unit>('./cs-sl/units/*.json', { eager: true, import: 'default' });
import csSlResources from './cs-sl/resources.json';

export const PACK_METAS: PackMeta[] = [
  {
    id: 'cs-sl',
    source: 'cs',
    target: 'sl',
    sourceName: { cs: 'čeština', sl: 'češčina', en: 'Czech' },
    targetName: { cs: 'slovinština', sl: 'slovenščina', en: 'Slovenian' },
    ttsTarget: 'sl-SI',
    ttsSource: 'cs-CZ',
    available: true,
  },
  {
    id: 'sl-pl',
    source: 'sl',
    target: 'pl',
    sourceName: { cs: 'slovinština', sl: 'slovenščina', en: 'Slovenian' },
    targetName: { cs: 'polština', sl: 'poljščina', en: 'Polish' },
    ttsTarget: 'pl-PL',
    ttsSource: 'sl-SI',
    available: false,
  },
  {
    id: 'sl-cs',
    source: 'sl',
    target: 'cs',
    sourceName: { cs: 'slovinština', sl: 'slovenščina', en: 'Slovenian' },
    targetName: { cs: 'čeština', sl: 'češčina', en: 'Czech' },
    ttsTarget: 'cs-CZ',
    ttsSource: 'sl-SI',
    available: false,
  },
];

function build(meta: PackMeta, unitMods: Record<string, Unit>, resources: Resource[]): Pack {
  const units = Object.values(unitMods).sort((a, b) => a.order - b.order);
  const itemById = new Map();
  const unitOfItem = new Map();
  for (const u of units)
    for (const it of u.items) {
      itemById.set(it.id, it);
      unitOfItem.set(it.id, u);
    }
  return { meta, units, resources, itemById, unitOfItem };
}

const cache = new Map<string, Pack>();

export function getPack(id: string): Pack | undefined {
  if (cache.has(id)) return cache.get(id);
  const meta = PACK_METAS.find((m) => m.id === id);
  if (!meta || !meta.available) return undefined;
  let p: Pack | undefined;
  if (id === 'cs-sl') p = build(meta, csSlUnits, (csSlResources as { resources: Resource[] }).resources);
  if (p) cache.set(id, p);
  return p;
}

/** For tests (node, no import.meta.glob): build a pack from raw data. */
export function buildPack(meta: PackMeta, units: Unit[], resources: Resource[]): Pack {
  return build(meta, Object.fromEntries(units.map((u) => [u.id, u])), resources);
}
