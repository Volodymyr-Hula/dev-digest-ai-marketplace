import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from './App';
import { clearCache } from './data';
import { catalog, serve } from './testing';

beforeEach(() => { clearCache(); window.location.hash = ''; vi.stubGlobal('scrollTo', vi.fn()); });
afterEach(cleanup);

test('says that the catalog is loading, then shows it', async () => {
  serve({ 'index.json': catalog });
  render(<App />);
  expect(screen.getByRole('status').textContent).toMatch(/Loading/);
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('market');
  expect(document.title).toBe('market');
});

test.each([
  ['a missing file', 404, /server answered 404/],
  ['broken JSON', '{', /not valid JSON/],
  ['another schema version', { ...catalog, schemaVersion: 2 }, /another version/],
  ['missing fields', { schemaVersion: 1 }, /unexpected content/],
])('explains %s and can try again', async (_name, answer, message) => {
  serve({ 'index.json': answer });
  render(<App />);
  expect((await screen.findByRole('alert')).textContent).toMatch(message);
  expect(screen.getByRole('link', { name: 'in the repository on GitHub' })).toBeTruthy();
  serve({ 'index.json': catalog });
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('market');
});

test('moving to another page changes the title and moves focus to its heading', async () => {
  serve({ 'index.json': catalog });
  render(<App />);
  const first = await screen.findByRole('heading', { level: 1 });
  expect(document.activeElement).not.toBe(first);
  act(() => { window.location.hash = '#/nope'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
  const heading = await screen.findByRole('heading', { level: 1, name: 'Not found' });
  expect(document.activeElement).toBe(heading);
  expect(document.title).toBe('Not found · market');
});
