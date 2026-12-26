import { Markdown } from '../markdown/Markdown';
import type { CatalogIndex, Plugin } from '../types';

export function ReleaseNotes({ text, plugin, index }: { text: string; plugin: Plugin; index: CatalogIndex }) {
  return <Markdown text={text} path={`${plugin.sourcePath}/CHANGELOG.md`} repository={index.marketplace.repository} commit={index.commit} />;
}
