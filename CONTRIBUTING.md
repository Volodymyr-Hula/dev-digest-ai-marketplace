# Contributing

## Where files go

```text
.claude-plugin/marketplace.json     list of plugins: name, source, description
plugins/<plugin>/
  .claude-plugin/plugin.json        name, version, dependencies
  README.md CHANGELOG.md COMPATIBILITY.md LICENSE
  NOTICE.md                         only when it ships third-party content
  skills/<skill>/SKILL.md           plus references/ and scripts/
  agents/<agent>.md
  hooks/hooks.json
  evals/<case>/                     only in a plugin without dependencies
evals/<case>/                       cases that need several plugins: prompt.md, graders/*.md, scaffold.sh
scripts/check-plugins.mjs           static checks
scripts/build-index.mjs             data of the catalog site
site/                               the catalog site
tests/                              tests of scripts and hooks
docs/                               rules for authors
```

Only the folder of a plugin is installed. A file it needs must live inside it or in a plugin it depends on.

## Before a pull request

You need Node 22 or newer and Claude Code. None of these commands calls a model.

```bash
npm ci
npm test
npm run check
npm run build:index
claude plugin validate --strict .
claude plugin validate --strict plugins/<plugin>
```

`build:index` fails when the [catalog](docs/SITE-SPEC.md) could not show your plugin correctly. If you change `site/`, run its checks too; they are listed there.

Try your change in a real session with the plugin and its dependencies loaded from disk:

```bash
claude --plugin-dir plugins/<plugin> --plugin-dir plugins/<dependency>
```

Evals call a model and use your plan or API credit: see [Evals](evals/README.md). Run them when behaviour changes, and say in the pull request which ones you ran.

## Checklist

- [ ] The change belongs to this plugin: same owner, same consumer, same release ([guidelines](docs/PLUGIN-GUIDELINES.md)).
- [ ] No text tied to one repository, no secrets, no absolute paths.
- [ ] References to agents and skills use the full name, `plugin:component`.
- [ ] Tools of an agent are the smallest set that works, and the README lists them.
- [ ] A change of behaviour has an eval case, with samples for its patterns in `tests/fixtures/grader-samples.json`.
- [ ] README, CHANGELOG and COMPATIBILITY are up to date.
- [ ] The version in `plugin.json` is raised when users should get the change ([releases](docs/RELEASES.md)).

## Add a dependency on another plugin

1. Add it to `dependencies` in your `plugin.json` with a range, for example `{ "name": "research-tools", "version": "^1.0.0" }`.
2. Refer to its parts by full name, `research-tools:researcher`.
3. Say in your README what you use it for.
4. Run `npm run check`: it fails on an unknown component and on a plugin missing from `dependencies`.

## Add a plugin

1. Create `plugins/<name>/` with the files above. The name in `plugin.json` and in `marketplace.json` must be the same.
2. Add an entry with `name`, `source` and `description` to `marketplace.json`. Keep `version` in `plugin.json` only.
3. Add an owner to [CODEOWNERS](CODEOWNERS).
