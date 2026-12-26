import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test as base } from '@playwright/test';

const readJson = (path: string) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));
const market = readJson('.claude-plugin/marketplace.json');
// Expectations come from the manifests, so that a release does not break these tests.
const sdd = readJson('plugins/sdd-engineering/.claude-plugin/plugin.json');

const ROUTES: [hash: string, heading: string][] = [
  ['#/', market.name],
  ['#/search', 'Search'],
  ['#/plugin/sdd-engineering', 'sdd-engineering'],
  ['#/artifact/sdd-engineering.skill.run-plan', 'run-plan'],
  ['#/whats-new', 'What’s new'],
  ['#/getting-started', 'Getting started'],
  ['#/plugin/ghost', 'Not found'],
];

/** Every test also fails on an uncaught error or a violation of the content security policy. */
const test = base.extend<{ problems: string[] }>({
  problems: [async ({ page }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) problems.push(m.text()); });
    await use(problems);
    expect(problems).toEqual([]);
  }, { auto: true }],
});

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
/** Opens a page and waits until nothing on it is loading. */
async function open(page: Page, hash: string) {
  await page.goto(`./${hash}`);
  await expect(h1(page)).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: /^Loading|reading the documentation/ })).toHaveCount(0);
}

for (const [hash, heading] of ROUTES) {
  test(`${hash} opens directly and after a reload`, async ({ page }) => {
    await open(page, hash);
    await expect(h1(page)).toHaveText(heading);
    await page.reload();
    await expect(h1(page)).toHaveText(heading);
    await expect(page).toHaveTitle(heading === market.name ? market.name : `${heading} · ${market.name}`);
  });
}

test('plugin page matches the manifest', async ({ page }) => {
  await open(page, '#/plugin/sdd-engineering');
  const facts = page.getByRole('complementary');
  await expect(facts).toContainText(sdd.version);
  for (const d of sdd.dependencies) {
    const link = facts.getByRole('link', { name: d.name, exact: true }).first();
    await expect(link).toHaveAttribute('href', `#/plugin/${d.name}`);
    await expect(link.locator('..')).toContainText(d.version);
  }
});

test('finds a plugin by keyword, a skill by its name with a mistake and by a word of its text', async ({ page }) => {
  await open(page, '#/');
  await page.getByRole('searchbox').fill('sdd');
  await page.keyboard.press('Enter');
  const results = page.getByRole('main').getByRole('listitem');
  await expect(results.filter({ has: page.getByRole('link', { name: 'sdd-engineering', exact: true }) })).toHaveCount(1);
  await page.getByRole('searchbox').fill('run-plam');
  await expect(results.first().getByRole('link')).toHaveText('run-plan');
  await page.getByRole('searchbox').fill('nested aggregate preload');
  await expect(page.getByRole('heading', { name: /Nothing found/ })).toBeVisible();
  // A word from the text of the skill that its name and description do not contain.
  await page.getByRole('searchbox').fill('DONE-WITH-GAPS');
  await expect(results.getByRole('link', { name: 'run-plan', exact: true })).toBeVisible();
  await results.getByRole('link', { name: 'run-plan', exact: true }).click();
  await expect(h1(page)).toHaveText('run-plan');
  await expect(h1(page)).toBeFocused();
});

test('Copy install copies the exact command', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '#/plugin/sdd-engineering');
  await page.getByRole('button', { name: 'Copy install' }).click();
  await expect(page.getByText('Copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('/plugin install sdd-engineering@dev-digest-ai-marketplace');
});

test('hostile Markdown runs nothing and loads nothing', async ({ page }) => {
  const foreign: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4319/')) foreign.push(r.url()); });
  await page.route('**/bodies/sdd-engineering.readme.md', (route) => route.fulfill({
    contentType: 'text/markdown',
    body: [
      '# Hostile', '<script>window.hacked = 1</script>', '<img src=x onerror="window.hacked = 1">', '<svg onload="window.hacked = 1"></svg>',
      '<iframe src="https://example.com"></iframe>', '![pixel](https://example.com/pixel.png)',
      '[one](javascript:window.hacked=1)', '[two](data:text/html,<script>1</script>)', '[three](JaVaScRiPt:window.hacked=1)', 'The end.',
    ].join('\n\n'),
  }));
  await open(page, '#/plugin/sdd-engineering');
  await expect(page.getByText('The end.')).toBeVisible();
  const text = page.locator('.markdown').first();
  await expect(text).toContainText('<script>window.hacked = 1</script>');
  await expect(text.locator('script, img, svg, iframe')).toHaveCount(0);
  await expect(text.getByRole('link')).toHaveText(['pixel']);
  await text.getByText('one', { exact: true }).click();
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
  expect(foreign).toEqual([]);
});

test('the policy blocks inline scripts', async ({ page, problems }) => {
  await open(page, '#/');
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /default-src 'none'; script-src 'self'/);
  const directive = await page.evaluate(() => new Promise((resolve) => {
    document.addEventListener('securitypolicyviolation', (e) => resolve(e.effectiveDirective));
    const script = document.createElement('script');
    script.textContent = 'window.hacked = 1';
    document.body.append(script);
    setTimeout(() => resolve('nothing was blocked'), 2000);
  }));
  expect(directive).toMatch(/^script-src/);
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
  await expect.poll(() => problems.length).toBeGreaterThan(0);
  problems.length = 0; // this violation was the point
});

test('an unavailable index is explained and can be loaded again', async ({ page }) => {
  await page.route('**/index.json', (route) => route.fulfill({ status: 503 }));
  await page.goto('./');
  await expect(h1(page)).toHaveText('The catalog could not be loaded');
  await expect(page.getByRole('alert')).toContainText('503');
  await page.unroute('**/index.json');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(h1(page)).toHaveText(market.name);
});

for (const [hash] of [...ROUTES, ['#/search?q=xyzzy'], ['#/artifact/engineering-paved-path.skill.react-testing-library'], ['#/artifact/sdd-engineering.hook.PostToolUse']] as [string][]) {
  test(`${hash} fits 320 px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, hash);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${hash} has no serious accessibility problem, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await open(page, hash);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => [v.id, v.nodes.map((n) => n.html)])).toEqual([]);
    });
  }
}

test('works with the keyboard alone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, '#/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('searchbox')).toBeFocused();
  expect(await page.getByRole('searchbox').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
  await page.keyboard.type('zod');
  await page.keyboard.press('Enter');
  await expect(h1(page)).toBeFocused();

  // A block that scrolls sideways can be reached and scrolled.
  await open(page, '#/artifact/engineering-paved-path.skill.zod');
  const block = page.locator('.markdown > div[tabindex="0"]').first();
  await block.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => block.evaluate((e) => e.scrollLeft)).toBeGreaterThan(0);
});
