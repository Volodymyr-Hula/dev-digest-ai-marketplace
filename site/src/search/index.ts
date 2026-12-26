import MiniSearch from 'minisearch';
import { loadBody } from '../data';
import type { CatalogIndex, Kind } from '../types';

export interface Entry {
  /** Also the key of its text: a plugin name or an artifact id. */
  id: string;
  kind: Kind;
  name: string;
  /** Plugin the entry belongs to; for a plugin, itself. */
  plugin: string;
  description: string;
}

export interface Texts {
  byId: Map<string, string>;
  missing: number;
}

export function entries({ plugins, artifacts }: CatalogIndex): Entry[] {
  return plugins.flatMap((p) => [
    { id: p.name, kind: 'plugin' as const, name: p.name, plugin: p.name, description: p.description },
    ...artifacts.filter((a) => a.plugin === p.name).map((a) => ({ id: a.id, kind: a.kind, name: a.name, plugin: a.plugin, description: a.description })),
  ]);
}

/** Loads every README, skill and agent text. Files that fail are counted, not thrown. */
export async function loadTexts({ plugins, artifacts }: CatalogIndex): Promise<Texts> {
  const sources = [
    ...plugins.map((p) => [p.name, p.readme] as const),
    ...artifacts.flatMap((a) => (a.kind === 'hook' ? [] : [[a.id, a.body] as const])),
  ];
  const results = await Promise.allSettled(sources.map(([, path]) => loadBody(path)));
  const byId = new Map<string, string>();
  results.forEach((r, i) => { if (r.status === 'fulfilled') byId.set(sources[i]![0], r.value); });
  return { byId, missing: sources.length - byId.size };
}

export function createSearch(index: CatalogIndex, texts: Map<string, string>): (query: string, kind: Kind | null) => Entry[] {
  const all = entries(index);
  const byId = new Map(all.map((e) => [e.id, e]));
  const keywords = new Map(index.plugins.map((p) => [p.name, p.keywords.join(' ')]));
  const engine = new MiniSearch({
    fields: ['name', 'keywords', 'description', 'text', 'context'],
    searchOptions: {
      boost: { name: 8, keywords: 4, description: 2, text: 1, context: 0.2 },
      combineWith: 'AND',
      prefix: true,
      fuzzy: (term) => (term.length >= 4 ? 1 : false),
    },
  });
  engine.addAll(all.map((e) => ({
    ...e,
    keywords: e.kind === 'plugin' ? keywords.get(e.id) : '',
    text: texts.get(e.id) ?? '',
    // Finds a component by its full name and by the keywords of its plugin, below direct matches.
    context: e.kind === 'plugin' ? '' : `${e.plugin} ${keywords.get(e.plugin)}`,
  })));
  return (query, kind) => {
    const found = query.trim() ? engine.search(query).map((r) => byId.get(r.id as string)!) : all;
    return kind ? found.filter((e) => e.kind === kind) : found;
  };
}
