import { addCommand, installCommand } from '../install';
import type { CatalogIndex } from '../types';
import { CopyCommand } from './CopyCommand';

export function Install({ plugin, index }: { plugin: string; index: CatalogIndex }) {
  return (
    <>
      <h2>Install</h2>
      <CopyCommand command={installCommand(index, plugin)} label="Copy install" />
      <p>First time here? Add the marketplace before that:</p>
      <CopyCommand command={addCommand(index)} label="Copy marketplace" />
    </>
  );
}
