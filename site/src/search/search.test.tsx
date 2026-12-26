import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { clearCache } from '../data';
import { parseRoute, useHash } from '../router';
import { catalog, everything, serve } from '../testing';
import { createSearch } from './index';
import { SearchPage } from './SearchPage';

beforeEach(clearCache);
afterEach(cleanup);

const search = createSearch(catalog, new Map([['mid.agent.worker', 'You work with zebras.'], ['app', 'Mentions rules once.']]));
const names = (q: string, kind: Parameters<typeof search>[1] = null) => search(q, kind).map((e) => e.id);

test('finds by name, keyword, description and text', () => {
  expect(names('run-plan')[0]).toBe('app.skill.run-plan');
  expect(names('foundation')).toEqual(['base', 'base.skill.rules']);
  expect(names('base:rules')[0]).toBe('base.skill.rules');
  expect(names('layer')).toEqual(['base.skill.rules']);
  expect(names('zebras')).toEqual(['mid.agent.worker']);
  expect(names('posttooluse')).toEqual(['app.hook.PostToolUse']);
});

test('accepts the start of a word and one mistake in longer words', () => {
  expect(names('zeb')).toEqual(['mid.agent.worker']);
  expect(names('zebrsa')).toEqual([]);
  expect(names('zabras')).toEqual(['mid.agent.worker']);
  expect(names('zab')).toEqual([]);
});

test('all words must match and a name counts more than a text', () => {
  expect(names('work zebras')).toEqual(['mid.agent.worker']);
  expect(names('layer zebras')).toEqual([]);
  expect(names('rules')).toEqual(['base.skill.rules', 'app']);
});

test('an empty query lists everything, the filter narrows it', () => {
  expect(names('  ')).toHaveLength(7);
  expect(names('', 'plugin')).toEqual(['base', 'mid', 'app']);
  expect(names('rules', 'plugin')).toEqual(['app']);
});

function Page() {
  const route = parseRoute(useHash());
  return route.page === 'search' ? <SearchPage index={catalog} q={route.q} kind={route.kind} /> : null;
}

test('query and filter live in the address', async () => {
  serve(everything);
  window.location.hash = '#/search?q=zebras';
  render(<Page />);
  expect(await screen.findByText('1 result for “zebras”')).toBeTruthy();
  const field = screen.getByRole<HTMLInputElement>('searchbox');
  await userEvent.clear(field);
  await userEvent.type(field, 'rules');
  await userEvent.click(screen.getByRole('radio', { name: 'Skills' }));
  expect(window.location.hash).toBe('#/search?q=rules&kind=skill');
  expect(screen.getByRole('link', { name: 'rules' }).getAttribute('href')).toBe('#/artifact/base.skill.rules');
});

test('texts load with the first query, not before', async () => {
  serve(everything);
  window.location.hash = '#/search';
  render(<Page />);
  expect(screen.getByText('7 results')).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
  await userEvent.type(screen.getByRole('searchbox'), 'zebras');
  expect(await screen.findByText('1 result for “zebras”')).toBeTruthy();
});

test('nothing found: names the query, resets the filter, lists the plugins', async () => {
  serve(everything);
  window.location.hash = '#/search?q=zebras&kind=hook';
  render(<Page />);
  const empty = await screen.findByRole('region', { name: 'Nothing found for “zebras”' });
  expect(within(empty).getAllByRole('link')).toHaveLength(3);
  await userEvent.click(within(empty).getByRole('button', { name: 'Search everything' }));
  expect(screen.getByRole('link', { name: 'worker' })).toBeTruthy();
});

test('says so when some texts are missing and still searches the rest', async () => {
  serve({ ...everything, 'bodies/mid.agent.worker.md': 500 });
  window.location.hash = '#/search?q=rules';
  render(<Page />);
  expect(await screen.findByText(/Some texts could not be loaded/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'rules' })).toBeTruthy();
});
