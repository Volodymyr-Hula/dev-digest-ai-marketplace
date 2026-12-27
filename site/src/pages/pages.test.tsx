import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '../App';
import { clearCache } from '../data';
import { catalog, everything, releases, releaseStates, serve } from '../testing';

beforeEach(() => { clearCache(); vi.stubGlobal('scrollTo', vi.fn()); });
afterEach(cleanup);

const open = async (hash: string, files: Record<string, unknown> = everything) => {
  serve(files);
  window.location.hash = hash;
  render(<App />);
  return screen.findByRole('heading', { level: 1 });
};
const facts = () => screen.getByRole('complementary', { name: 'Facts and installation' });

test('home lists the plugins with version, content and dependencies', async () => {
  await open('#/');
  const row = screen.getByRole('heading', { level: 3, name: 'app' }).closest('li')!;
  expect(await within(row).findByText('Released 2026-02-03')).toBeTruthy();
  expect(row.textContent).toContain('1.1.0');
  expect(row.textContent).toContain('1 skill, 1 hook. Depends on mid');
  expect(await screen.findByText('3 plugins, 2 skills, 1 agent, 1 hook, 2 releases')).toBeTruthy();
});

test('home search opens the search page', async () => {
  await open('#/');
  await userEvent.type(screen.getByRole('searchbox'), 'zebras{Enter}');
  expect(window.location.hash).toBe('#/search?q=zebras');
});

test('plugin page shows everything about the plugin', async () => {
  expect((await open('#/plugin/app')).textContent).toBe('app');
  expect(await screen.findByText('The readme of app.')).toBeTruthy();
  const aside = facts();
  expect(within(aside).getByText('/plugin install app@market')).toBeTruthy();
  expect(within(aside).getByText('/plugin marketplace add https://github.com/someone/market.git')).toBeTruthy();
  expect(aside.textContent).toMatch(/Owner@team/);
  expect(aside.textContent).toMatch(/Claude Codeany version/);
  expect(aside.textContent).toMatch(/LicenseMIT/);
  expect(within(aside).getByRole('link', { name: 'base' }).closest('li')?.textContent).toContain('indirect');
  expect(aside.textContent).toContain('The stable channel has version 1.0.0.');
  for (const name of ['run-plan', 'PostToolUse']) expect(screen.getByRole('link', { name })).toBeTruthy();
  expect(screen.getAllByRole('article').map((a) => a.querySelector('h3')?.textContent)).toEqual(['1.1.0 latest', '1.0.0 stable']);
});

test('plugin page links to its consumers', async () => {
  await open('#/plugin/base');
  expect(within(facts()).getByRole('link', { name: 'mid' }).getAttribute('href')).toBe('#/plugin/mid');
});

test.each([
  ['noTags', ['1.0.0'], ['Not released yet']],
  ['current', ['1.0.0 latest'], ['Released 2026-01-02']],
  ['ahead', ['1.2.0', '1.1.0 latest', '1.0.0 stable'], ['Not released yet', 'Latest release: 1.1.0', 'The stable channel has version 1.0.0.']],
] as const)('release history in state %s', async (state, history, texts) => {
  const own = releaseStates[state];
  await open('#/plugin/app', {
    ...everything,
    'index.json': { ...catalog, plugins: catalog.plugins.map((p) => (p.name === 'app' ? { ...p, version: own.current } : p)) },
    'releases.json': { ...releases, plugins: { ...releases.plugins, app: own } },
  });
  await screen.findAllByRole('article');
  expect(screen.getAllByRole('article').map((a) => a.querySelector('h3')?.textContent)).toEqual(history);
  for (const text of texts) expect(facts().textContent).toContain(text);
  if (state !== 'ahead') expect(facts().textContent).not.toContain('stable channel');
});

test('skill, agent and hook pages', async () => {
  await open('#/artifact/app.skill.run-plan');
  expect(await screen.findByText('Coordinates agents.')).toBeTruthy();
  expect(facts().textContent).toContain('Only you can start it, with /app:run-plan.');
  expect(facts().textContent).toContain('argument-hint<plan>');
  expect(within(facts()).getByText('/plugin install app@market')).toBeTruthy();
  cleanup();
  await open('#/artifact/mid.agent.worker');
  expect(facts().textContent).toContain('toolsRead, Grep');
  cleanup();
  await open('#/artifact/app.hook.PostToolUse');
  expect(screen.getByText('node ledger.mjs')).toBeTruthy();
});

test('what’s new lists unreleased versions first, then releases by date', async () => {
  await open('#/whats-new');
  await screen.findByRole('heading', { name: 'In main, not released' });
  expect(screen.getAllByRole('article').map((a) => a.querySelector('h3')?.textContent)).toEqual(['base 1.0.0', 'mid 1.0.0', 'app 1.1.0 latest', 'app 1.0.0 stable']);
});

test('getting started uses the real names', async () => {
  await open('#/getting-started');
  expect(screen.getByText('/plugin marketplace add https://github.com/someone/market.git')).toBeTruthy();
  expect(screen.getByText('/plugin install app@market')).toBeTruthy();
});

test.each(['#/plugin/ghost', '#/artifact/ghost', '#/plugin/constructor', '#/x'])('%s is not found', async (hash) => {
  expect((await open(hash)).textContent).toBe('Not found');
  expect(screen.getByRole('link', { name: 'Search the catalog' })).toBeTruthy();
});

test('a missing text, releases or totals break only their own block', async () => {
  await open('#/plugin/app', { ...everything, 'bodies/app.readme.md': 500, 'releases.json': 500 });
  await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));
  const alerts = screen.getAllByRole('alert');
  expect(alerts.map((a) => a.textContent)).toEqual([expect.stringMatching(/^This text could not be loaded/), expect.stringMatching(/^The releases could not be loaded/)]);
  expect(facts().textContent).toContain('1.1.0');
  expect(facts().textContent).not.toContain('Not released yet');
  serve(everything);
  await userEvent.click(within(alerts[0]!).getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('The readme of app.')).toBeTruthy();
  cleanup();
  clearCache();
  await open('#/', { ...everything, 'stats.json': '{' });
  expect((await screen.findByRole('alert')).textContent).toMatch(/totals could not be loaded/);
  expect(screen.getByRole('heading', { level: 3, name: 'app' })).toBeTruthy();
});
