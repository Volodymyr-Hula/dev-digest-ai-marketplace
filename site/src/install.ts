import type { CatalogIndex } from './types';

/** The full address: with `owner/repo` Claude Code looks up dependency tags over SSH and warns without a key. */
export const marketplaceUrl = (index: CatalogIndex) => `${index.marketplace.repository}.git`;
export const addCommand = (index: CatalogIndex) => `/plugin marketplace add ${marketplaceUrl(index)}`;
export const installCommand = (index: CatalogIndex, plugin: string) => `/plugin install ${plugin}@${index.marketplace.name}`;
export const sourceUrl = (index: CatalogIndex, path: string) => `${index.marketplace.repository}/blob/${index.commit}/${path}`;
