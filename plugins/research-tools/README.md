# research-tools

One read-only agent, `research-tools:researcher`. It answers questions about a codebase or about public docs and backs every finding with `file:line`, a commit or a page it opened. What it cannot prove goes to `gaps`.

Ask for it in words, for example: "Use research-tools:researcher to find out how sessions expire here". Several independent questions can run in parallel.

The reply is one JSON block: `answer`, `findings`, `gaps`, `sources`.

## Install

```bash
claude plugin marketplace add https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace.git --scope project
claude plugin install research-tools@dev-digest-ai-marketplace --scope project
```

Then start a new session or run `/reload-plugins`.

## Rights and limits

| Tools | Not available |
|---|---|
| Read, Grep, Glob, Bash, WebSearch, WebFetch | Write, Edit, Agent |

- "Read-only" is partly an instruction. The agent has no Write or Edit, but Bash could change a file; its prompt forbids that and your permission settings still apply.
- It uses the network through WebSearch and WebFetch. Its prompt tells it not to put project names or code into search queries.
- It loads no skills and needs no credentials.

Versions: [COMPATIBILITY.md](COMPATIBILITY.md), [CHANGELOG.md](CHANGELOG.md).
