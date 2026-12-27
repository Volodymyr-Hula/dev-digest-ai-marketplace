import { CopyCommand } from '../components/CopyCommand';
import { addCommand, installCommand, marketplaceUrl, sourceUrl } from '../install';
import type { CatalogIndex } from '../types';

export function GettingStartedPage({ index }: { index: CatalogIndex }) {
  // The plugin that builds on the others shows best what an install brings.
  const example = index.plugins.reduce((a, b) => (b.dependencies.length > a.dependencies.length ? b : a));
  const market = index.marketplace.name;
  return (
    <div className="prose">
      <h1 tabIndex={-1}>Getting started</h1>
      <p>Type these commands in a Claude Code session.</p>

      <h2>1. Add the marketplace</h2>
      <CopyCommand command={addCommand(index)} label="Copy marketplace" />

      <h2>2. Install a plugin</h2>
      <CopyCommand command={installCommand(index, example.name)} label="Copy install" />
      <p>The plugins it depends on are installed with it{example.dependencies.length > 0 && <>: {example.dependencies.map((d) => d.name).join(', ')}</>}.</p>

      <h2>3. Load it</h2>
      <CopyCommand command="/reload-plugins" label="Copy reload" />
      <p>A new session does the same.</p>

      <h2>For a whole team</h2>
      <p>These terminal commands write the choice into the project’s settings, so that you can commit it:</p>
      <CopyCommand command={`claude plugin marketplace add ${marketplaceUrl(index)} --scope project`} label="Copy project marketplace" />
      <CopyCommand command={`claude plugin install ${example.name}@${market} --scope project`} label="Copy project install" />

      <h2>Update</h2>
      <p>Refresh the catalog, then update the plugin. Reload or start a new session afterwards.</p>
      <CopyCommand command={`claude plugin marketplace update ${market}`} label="Copy catalog update" />
      <CopyCommand command={`claude plugin update ${example.name}@${market}`} label="Copy plugin update" />

      <h2>Current and stable</h2>
      <p>
        This catalog shows the current channel: what is in the main branch. The stable channel is the last version that was checked end to end.
        A plugin page names the stable version when it differs. <a href={sourceUrl(index, 'docs/RELEASES.md')}>How releases and channels work</a>
      </p>
    </div>
  );
}
