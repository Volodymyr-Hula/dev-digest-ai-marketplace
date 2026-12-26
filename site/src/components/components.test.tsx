import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { catalog, releaseStates } from '../testing';
import { CopyCommand } from './CopyCommand';
import { DependencyTree } from './DependencyTree';
import { composition } from './PluginRow';
import { VersionStatus } from './VersionStatus';

afterEach(cleanup);

test.each([
  ['noTags', '1.0.0', '1.0.0 Not released yet'],
  ['current', '1.0.0', '1.0.0 Released 2026-01-02 latest'],
  ['behindStable', '1.1.0', '1.1.0 Released 2026-02-03 latest'],
  ['ahead', '1.2.0', '1.2.0 Not released yet Latest release: 1.1.0'],
] as const)('version in state %s', (state, version, text) => {
  const { container } = render(<VersionStatus version={version} releases={releaseStates[state]} />);
  expect(container.textContent).toBe(text);
});

test('without release data only the version is shown', () => {
  expect(render(<VersionStatus version="1.0.0" releases={undefined} />).container.textContent).toBe('1.0.0');
});

test('copies exactly the command and says so', async () => {
  const user = userEvent.setup();
  render(<CopyCommand command="/plugin install app@market" label="Copy install" />);
  await user.click(screen.getByRole('button', { name: 'Copy install' }));
  expect(await navigator.clipboard.readText()).toBe('/plugin install app@market');
  expect(screen.getByRole('status').textContent).toBe('Copied');
});

test('selects the command when the clipboard is not available', async () => {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
  render(<CopyCommand command="/plugin install app@market" label="Copy install" />);
  await user.click(screen.getByRole('button', { name: 'Copy install' }));
  expect(screen.getByRole('status').textContent).toMatch(/did not allow copying/);
  expect(window.getSelection()?.toString()).toBe('/plugin install app@market');
});

test('dependency tree nests and marks indirect dependencies', () => {
  const [base, , app] = catalog.plugins;
  render(<DependencyTree plugin={app!} plugins={catalog.plugins} />);
  const mid = screen.getByRole('link', { name: 'mid' }).closest('li')!;
  expect(within(mid).getByRole('link', { name: 'base' }).closest('li')?.textContent).toBe('base ^1.0.0 indirect');
  cleanup();
  render(<DependencyTree plugin={base!} plugins={catalog.plugins} />);
  expect(screen.getByText(/None/)).toBeTruthy();
});

test('composition is counted in words', () => {
  expect(catalog.plugins.map((p) => composition(p, catalog))).toEqual(['1 skill', '1 agent', '1 skill, 1 hook']);
});
