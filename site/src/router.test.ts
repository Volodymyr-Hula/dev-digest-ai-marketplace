import { expect, test } from 'vitest';
import { artifactHref, parseRoute, pluginHref, searchHref } from './router';

test('every route is recognised', () => {
  for (const hash of ['', '#', '#/']) expect(parseRoute(hash)).toEqual({ page: 'home' });
  expect(parseRoute('#/search')).toEqual({ page: 'search', q: '', kind: null });
  expect(parseRoute('#/plugin/sdd-engineering')).toEqual({ page: 'plugin', name: 'sdd-engineering' });
  expect(parseRoute('#/artifact/app.skill.go')).toEqual({ page: 'artifact', id: 'app.skill.go' });
  expect(parseRoute('#/whats-new')).toEqual({ page: 'whats-new' });
  expect(parseRoute('#/getting-started')).toEqual({ page: 'getting-started' });
});

test('anything else is not found', () => {
  for (const hash of ['#/nope', '#/plugin', '#/plugin/', '#/plugin/a/b', '#/whats-new/x', '#section', '#/plugin/%E0%A4%A']) {
    expect(parseRoute(hash), hash).toEqual({ page: 'not-found' });
  }
});

test('addresses survive a round trip', () => {
  expect(parseRoute(searchHref('a&b=c? d#e', 'skill'))).toEqual({ page: 'search', q: 'a&b=c? d#e', kind: 'skill' });
  expect(parseRoute(pluginHref('a/b?c'))).toEqual({ page: 'plugin', name: 'a/b?c' });
  expect(parseRoute(artifactHref('a.hook.Stop'))).toEqual({ page: 'artifact', id: 'a.hook.Stop' });
  expect(searchHref('', null)).toBe('#/search');
});

test('an unknown kind is ignored', () => {
  expect(parseRoute('#/search?q=x&kind=toString')).toEqual({ page: 'search', q: 'x', kind: null });
});
