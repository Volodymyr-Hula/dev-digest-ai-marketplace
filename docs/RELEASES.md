# Releases

> Status: no plugin has been released yet. The commands below follow the Claude Code documentation. Steps marked *not rehearsed* have not been run in this repository.

## Versions

Each plugin has its own [SemVer](https://semver.org/) version in its `plugin.json`.

| Change | Example | Part |
|---|---|---|
| Breaks users | A renamed skill or agent, a different file location, a removed output field, a new required input | major |
| Adds behaviour | A new skill, a stricter but compatible rule, a new optional input | minor |
| Repairs | A clearer prompt, a fixed script, docs | patch |

`version` pins the plugin: users get a change only when it is raised.

A dependency range such as `^1.0.0` accepts new minor and patch versions. After a major release of a dependency, its consumers need their own release with a new range.

## Tags

A release is the tag `<plugin>--v<version>`, for example `research-tools--v1.0.0`. Claude Code uses these tags to find a dependency version that fits a range. Tags are never moved.

Before the first tags exist, an install takes the current copy from the marketplace and checks its version against the range.

## Release a plugin (*not rehearsed*)

1. Raise `version`, fill in the CHANGELOG with the date, update COMPATIBILITY.
2. Run the checks from [CONTRIBUTING](../CONTRIBUTING.md) and the plugin's evals. Note the commit and the eval results in the pull request.
3. Merge. Release dependencies before their consumers: `engineering-paved-path`, `research-tools`, `architecture-review`, `sdd-engineering`.
4. On the merged commit, in the plugin's folder:

   ```bash
   claude plugin tag --dry-run
   claude plugin tag --push
   ```

5. Rebuild the [catalog](SITE-SPEC.md), which reads the tags. Do the same after moving the `stable` branch:

   ```bash
   gh workflow run pages.yml --ref main
   ```

## Update (*not rehearsed*)

Refreshing the catalog and updating a plugin are two steps:

```bash
claude plugin marketplace update dev-digest-ai-marketplace
claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
```

Then `/reload-plugins` or a new session. How to see which version ran: [sdd-engineering README](../plugins/sdd-engineering/README.md#which-version-ran).

## Channels and going back (*not rehearsed*)

There is no rollback command. To go back, install from a marketplace that is pinned to an older state:

- **current**: this repository's default branch.
- **stable**: a marketplace pinned to the ref or commit of the last verified release.

Going back means: uninstall the plugin that came from *current*, install it from *stable*, reload, and run a small smoke check. The exact commands will be added here after the first rehearsal.

Files that a workflow wrote into a project (`spec/`, `INSIGHTS.md`) stay as they are. An older version must be able to read them; if a release changes their format, the CHANGELOG says how to go back.
