import type { CatalogIndex } from './types';

/** `owner/repo`, as `marketplace add` expects it. */
export const repositoryName = (index: CatalogIndex) => index.marketplace.repository.replace('https://github.com/', '');
export const addCommand = (index: CatalogIndex) => `/plugin marketplace add ${repositoryName(index)}`;
export const installCommand = (index: CatalogIndex, plugin: string) => `/plugin install ${plugin}@${index.marketplace.name}`;
export const sourceUrl = (index: CatalogIndex, path: string) => `${index.marketplace.repository}/blob/${index.commit}/${path}`;
