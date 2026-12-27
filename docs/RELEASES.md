# Releases

> Status: all four plugins were released as 1.0.0 on 2026-12-26, and `sdd-engineering` as 1.1.0 on 2026-12-27. Steps marked *rehearsed* were carried out with these releases.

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

Without a matching tag, an install takes the current copy from the marketplace and checks its version against the range.

## Release a plugin (*rehearsed with 1.0.0 and 1.1.0*)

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

## Update (*rehearsed: 1.0.0 to 1.1.0*)

Refreshing the catalog and updating a plugin are two steps:

```bash
claude plugin marketplace update dev-digest-ai-marketplace
claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
```

Then `/reload-plugins` or a new session. How to see which version ran: [sdd-engineering README](../plugins/sdd-engineering/README.md#which-version-ran).

## Channels (*rehearsed with 1.0.0*)

- **current**: the default branch of this repository.
- **stable**: the `stable` branch, which stands on the last verified release.

```bash
claude plugin marketplace add https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace.git --scope project          # current
claude plugin marketplace add https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace.git#stable --scope project   # stable
```

Both installs were checked in clean profiles. Use the full address: with the short `owner/repo` form Claude Code looks up dependency tags over SSH; without an SSH key it warns and takes the copy from the marketplace.

## Going back (*rehearsed: 1.1.0 to 1.0.0*)

There is no rollback command, and none is needed: `plugin update` takes the version of the channel, also when it is older. Switch the project to *stable* and update:

```bash
claude plugin marketplace add https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace.git#stable --scope project
claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
```

Adding the marketplace again only changes its address. The way forward is the same with the address of *current*. Then reload and check the version with `claude plugin list --json`.

After the return on 2026-12-27 the list showed `sdd-engineering` 1.0.0 with all three dependencies. The smoke eval ran against the plugins of `stable` (`scripts/eval-ref.sh origin/stable --case smoke-spec …`): gate green, and the ledger named version 1.0.0. An earlier run failed because Node was not on `PATH`, so the hook wrote no ledger; see [COMPATIBILITY](../plugins/sdd-engineering/COMPATIBILITY.md).

Files that a workflow wrote into a project (`spec/`, `INSIGHTS.md`) stay as they are. An older version must be able to read them; if a release changes their format, the CHANGELOG says how to go back.
