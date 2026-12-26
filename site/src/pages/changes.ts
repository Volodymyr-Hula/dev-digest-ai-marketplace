import type { CatalogIndex, Plugin, PluginReleases, Release, Releases } from '../types';

export interface Changes {
  unreleased: { plugin: Plugin; notes: string }[];
  released: { plugin: Plugin; release: Release; channels: PluginReleases }[];
}

/** Versions in main without a release, then every release, newest first. */
export function changes(index: CatalogIndex, releases: Releases): Changes {
  const known = index.plugins.flatMap((plugin) => {
    const channels = releases.plugins[plugin.name];
    return channels ? [{ plugin, channels }] : [];
  });
  return {
    unreleased: known.flatMap(({ plugin, channels }) => (channels.unreleasedNotes === null ? [] : [{ plugin, notes: channels.unreleasedNotes }])),
    released: known.flatMap(({ plugin, channels }) => channels.releases.map((release) => ({ plugin, release, channels })))
      .sort((a, b) => b.release.date.localeCompare(a.release.date)),
  };
}
