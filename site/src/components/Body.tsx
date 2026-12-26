import { loadBody, useResource } from '../data';
import { Markdown } from '../markdown/Markdown';
import type { CatalogIndex } from '../types';
import { Notice } from './Notice';

/** Loads one Markdown file of the catalog and shows it. A failure stays inside this block. */
export function Body({ file, path, index }: { file: string; path: string; index: CatalogIndex }) {
  const body = useResource(file, () => loadBody(file));
  if (body.status === 'loading') return <p role="status">Loading the text…</p>;
  if (body.status === 'error') return <Notice onRetry={body.retry}>This text could not be loaded ({body.message}).</Notice>;
  return <Markdown text={body.data} path={path} repository={index.marketplace.repository} commit={index.commit} />;
}
