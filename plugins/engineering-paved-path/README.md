# engineering-paved-path

Shared engineering skills. The agents of `architecture-review` and `sdd-engineering` load them by stack; you can use them on their own too.

| Skill | Use it for |
|---|---|
| `onion-architecture` | Layered backends: routes, services, repositories, ports and adapters |
| `fastify-best-practices` | Fastify routes, plugins, schemas, errors, deployment |
| `drizzle-orm-patterns` | Drizzle schema, queries, relations, transactions, migrations |
| `postgresql-table-design` | PostgreSQL tables, types, constraints, indexes |
| `zod` | Zod schemas, parsing, type inference |
| `react-best-practices` | React components, hooks, state, performance |
| `react-testing-library` | Tests of React components and hooks |
| `unit-testing` | Vitest unit tests: clock, cleanup, mocks, assertions |
| `mermaid-diagram` | Diagrams in Markdown |

Claude loads a skill when a task matches its description. By name: `/engineering-paved-path:zod`. `onion-architecture` is hidden from the menu; Claude loads it for projects that follow such layers.

A project's own rules always win over these skills.

## Install

```bash
claude plugin marketplace add https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace.git --scope project
claude plugin install engineering-paved-path@dev-digest-ai-marketplace --scope project
```

Then start a new session or run `/reload-plugins`.

## Limits

- The skills are reference text. They grant no tools and change no files by themselves.
- A new skill needs a named consumer: a longer list costs context in every session.

Sources and licenses of third-party skills: [NOTICE.md](NOTICE.md). Versions: [COMPATIBILITY.md](COMPATIBILITY.md), [CHANGELOG.md](CHANGELOG.md).
