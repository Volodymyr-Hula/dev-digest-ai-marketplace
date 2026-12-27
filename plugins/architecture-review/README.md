# architecture-review

One read-only agent, `architecture-review:architecture-reviewer`. It reviews local changes against the architecture rules your repository has written down.

Example: "Review my changes with architecture-review:architecture-reviewer, base `main`, rules in `docs/architecture.md`".

## Where the rules come from

1. Documents you name in the prompt.
2. `ARCHITECTURE.md`, `docs/architecture*`, structure docs and decision records.
3. `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, `README.md`.
4. Boundaries a tool already checks: dependency-cruiser, linter import rules, project references.

| Verdict | Meaning |
|---|---|
| `CLEAN` | No rule broken. If `rules_source` is empty, there were no written rules: `gaps` says so and the report has only notes |
| `ISSUES` | At least one broken rule (`violation`) or a coupling problem (`smell`) |
| `NOT_RUN` | The base ref did not resolve |

## Install

```bash
claude plugin marketplace add https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace.git --scope project
claude plugin install architecture-review@dev-digest-ai-marketplace --scope project
```

Then start a new session or run `/reload-plugins`.

It installs `engineering-paved-path` as a dependency and loads `onion-architecture` or `react-best-practices` from it when they fit the project.

## Rights and limits

| Tools | Not available |
|---|---|
| Read, Grep, Glob, Bash, Skill | Write, Edit, Agent, web, MCP |

- "Read-only" is partly an instruction. The agent has no Write or Edit, but Bash could change a file; its prompt forbids that and your permission settings still apply.
- It installs nothing. It runs a boundary checker only if the project already has one.
- It does not review security, tests or whether a spec is met.

Versions: [COMPATIBILITY.md](COMPATIBILITY.md), [CHANGELOG.md](CHANGELOG.md).
