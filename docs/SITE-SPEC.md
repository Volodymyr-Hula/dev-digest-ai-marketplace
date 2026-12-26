# Catalog site

A static site for discovery: find a plugin, skill, agent or hook, read its documentation, see its dependencies, copy the install command. Claude Code installs; the site only shows. There is no backend, no ratings and no download counter.

https://volodymyr-hula.github.io/dev-digest-ai-marketplace/

## Run it

```bash
npm ci
npm run build:index
cd site
npm ci
npm run dev
```

The checks of the site, in `site/`. The browser tests use the built site and need Chromium once:

```bash
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run preview` serves the built site. `SITE_BASE=/other-name/ npm run build` builds it for a fork with another repository name.

## Where the data comes from

`scripts/build-index.mjs` reads the repository and writes to `site/public/`. The output is not committed.

| Shown | Source |
|---|---|
| Plugins and their order | `.claude-plugin/marketplace.json` |
| Version, description, license, keywords, dependencies | `plugin.json`. The version comes from nowhere else |
| Owner | The `/plugins/<name>/` line of `CODEOWNERS` |
| Claude Code version | The `Claude Code` row of `COMPATIBILITY.md` |
| Skills, agents | `skills/*/SKILL.md` and `agents/*.md`: frontmatter and text |
| Hooks | `hooks/hooks.json`, one entry per event |
| Releases | Tags `<plugin>--v<version>`, with the `## <version>` section of `CHANGELOG.md` as notes |
| Stable version | `plugin.json` on the `stable` branch, if there is one |

A tag decides whether a version is released, not the word "unreleased" in a changelog.

### Files

Every JSON file has `schemaVersion` (1) and `commit`. Raise `schemaVersion` in `scripts/build-index.mjs` and `site/src/types.ts` when a field changes its meaning. The exact types are in [`site/src/types.ts`](../site/src/types.ts).

| File | Content |
|---|---|
| `index.json` | `marketplace`: `name`, `description`, `owner`, `repository`. `plugins[]`: `name`, `version`, `description`, `owners`, `author`, `license`, `keywords`, `compatibility`, `dependencies` (`name`, `range`, `direct`), `usedBy`, `artifacts` (ids), `sourcePath`, `readme`, `compatibilityBody`. `artifacts[]`: `id`, `kind`, `name`, `plugin`, `fullName`, `description`, `invocation`, `details`, `sourcePath`, `body` |
| `releases.json` | `plugins.<name>`: `current`, `currentReleased`, `latest` (highest release that is not a prerelease), `stable`, `unreleasedNotes`, `releases[]` (`version`, `tag`, `commit`, `date`, `notes`), newest first |
| `stats.json` | `counts`: `plugins`, `skills`, `agents`, `hooks`, `releases` |
| `bodies/` | Markdown without frontmatter: `<plugin>.readme.md`, `<plugin>.compatibility.md`, `<artifact id>.md` |

An artifact id is `<plugin>.<kind>.<name>`, for example `sdd-engineering.skill.run-plan`.

### When the build fails

Any problem stops the build with `file:line: message` and leaves no output: a broken catalog must not look like an empty one. Besides unreadable files and missing fields, these are problems:

- a name in frontmatter that differs from the folder or file name;
- no README, CHANGELOG, COMPATIBILITY, owner, or changelog section for a version;
- a dependency that is not in the marketplace, does not accept the current version, or closes a cycle;
- a kind of component the site has no page for, such as commands or MCP servers. Add the page first;
- plugins that name different repositories in `repository`;
- a tag whose version differs from `plugin.json` at that commit, or a `stable` branch with an unreleased version;
- a shallow clone, where releases would silently be missing.

## Pages

| Route | Content |
|---|---|
| `#/` | Search field, plugins, latest changes, totals |
| `#/search?q=<text>&kind=<kind>` | Results, filtered by plugin, skill, agent or hook |
| `#/plugin/<name>` | Install command, dependencies, consumers, owner, compatibility, components, README, releases |
| `#/artifact/<id>` | How it starts, its rights, its text, the install command of its plugin |
| `#/whats-new` | Versions in main that are not released, then all releases by date |
| `#/getting-started` | Add, install, reload, update, channels |

Anything else is "Not found". Routes are in the hash because GitHub Pages has no rewrite rules.

**Search** covers names, keywords, descriptions and texts, in this order of weight. It matches the start of a word, and one mistake in words of four letters or more. All words must match. A component is also found by its full name and by the keywords of its plugin, below direct matches. Texts load with the first query; if some fail, the page says so and searches the rest.

**Failures** stay as small as possible. Without `index.json` the page explains the problem and offers "Try again" and GitHub. Without another file only its block does.

**Accessibility.** The target is WCAG 2.2 AA: everything works with the keyboard, focus moves to the heading after navigation, states are written in words, and nothing but tables and code scrolls sideways at 320 px.

## Security

Text from the repository is not trusted.

1. `marked` turns Markdown into HTML. Raw HTML in the source is shown as text, images become links, only `https`, `http` and `mailto` links stay. Relative links lead to GitHub at the built commit.
2. `DOMPurify` removes everything outside a short list of tags and attributes. Nothing changes the HTML after it.
3. A Content Security Policy in the built page allows only files of the site itself. It is a `<meta>` tag, so it cannot forbid framing.

Both steps have their own tests with hostile input. Keep it that way: a test of the whole chain does not show that one of them stopped working.

## CI and GitHub settings

`validate.yml` runs on every pull request, `pages.yml` publishes after a merge. Actions are pinned to a commit. Neither workflow uses secrets or calls a model.

Set once by the repository administrator:

1. Settings → Pages → Source: **GitHub Actions**.
2. A branch ruleset for `main`: pull request with one approval and code owner review, required check `validate`, no force pushes, no deletion. Bypass: repository administrators, **for pull requests only**.
3. A tag ruleset for `*--v*`: no updates, no deletion, no force pushes.
4. Settings → Environments → `github-pages`: only `main` may deploy.
