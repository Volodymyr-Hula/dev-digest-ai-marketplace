# dev-digest-ai-marketplace

Claude Code plugins for spec-driven development. They were extracted from [DevDigest](https://github.com/Volodymyr-Hula/dev-digest) and work without it.

| Plugin | What it gives you | Depends on |
|---|---|---|
| [sdd-engineering](plugins/sdd-engineering/README.md) | Spec, plan, implementation, tests, review gate, retrospective | the three below |
| [architecture-review](plugins/architecture-review/README.md) | Review of local changes against your documented architecture | engineering-paved-path |
| [research-tools](plugins/research-tools/README.md) | Read-only research with evidence | |
| [engineering-paved-path](plugins/engineering-paved-path/README.md) | Nine engineering skills | |

Browse and search them in the [catalog](https://volodymyr-hula.github.io/dev-digest-ai-marketplace/).

## Install

```bash
claude plugin marketplace add https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace.git --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
```

Use the full address: with the short `owner/repo` form Claude Code looks up dependency versions over SSH and shows a warning if you have no SSH key.

Dependencies are installed automatically. Start a new session or run `/reload-plugins`, then read the [workflow](plugins/sdd-engineering/README.md).

## Contribute

[CONTRIBUTING.md](CONTRIBUTING.md) · [Plugin guidelines](docs/PLUGIN-GUIDELINES.md) · [Security](docs/SECURITY.md) · [Releases](docs/RELEASES.md) · [Catalog site](docs/SITE-SPEC.md)

MIT, see [LICENSE](LICENSE). Some skills have other authors: [NOTICE](plugins/engineering-paved-path/NOTICE.md).
