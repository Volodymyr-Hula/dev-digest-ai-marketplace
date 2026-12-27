# sdd-engineering

Spec-driven development in five steps: spec, plan, implementation with tests, independent review, retrospective.

| Step | Call | Result |
|---|---|---|
| 1. Spec | `/sdd-engineering:spec-creator <feature>` | `spec/<slug>/spec.md`. You approve it |
| 2. Plan | "Plan `spec/<slug>/spec.md` with sdd-engineering:implementation-planner" | `spec/<slug>/plan.md`. You read it |
| 3. Build and review | `/sdd-engineering:run-plan spec/<slug>/plan.md` | Code, tests, checks and two review verdicts. Nothing is committed |
| 4. Lessons, optional | `/sdd-engineering:engineering-insights` | Entries in `INSIGHTS.md` |
| 5. Retrospective, optional | `/sdd-engineering:workflow-retro <slug>` | `spec/<slug>/retro.md` |

`run-plan` and `workflow-retro` start only when you call them.

A spec can be approved once every non-functional requirement names an acceptance criterion that verifies it. Until then it stays `draft`, and `spec-creator` proposes the missing criterion. Specs approved before 1.1.0 stay valid.

## Install

```bash
claude plugin marketplace add https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace.git --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
```

Then start a new session or run `/reload-plugins`.

Dependencies are installed with it: `engineering-paved-path`, `research-tools`, `architecture-review`.

## Components

| Component | Kind | Role |
|---|---|---|
| `spec-creator` | skill | Asks about every gap, writes the spec |
| `run-plan` | skill | Coordinates agents, runs the checks, applies the review gate |
| `engineering-insights` | skill | Reads and records lessons |
| `workflow-retro` | skill | Metrics and findings for one feature |
| `implementation-planner` | agent | Turns an approved spec into tasks |
| `implementer` | agent | Does one task, source code only |
| `test-writer` | agent | Writes tests only |
| `plan-verifier` | agent | Compares the change with the spec |

**Why `spec-creator` is a skill.** It has to ask you questions, and a subagent cannot: Claude Code removes `AskUserQuestion` from every subagent. A skill runs in the main session. `run-plan` is a skill for the same reason.

## Files of a feature

| File in `spec/<slug>/` | Written by |
|---|---|
| `spec.md` | `spec-creator` |
| `assets/` | `spec-creator`: copies of design images |
| `plan.md` | `implementation-planner`; `run-plan` marks finished tasks |
| `ledger.jsonl` | the hook |
| `retro.md` | `workflow-retro` |

Another root folder: name it when you call `spec-creator`, or write it into the project instructions, for example "Specs live in `docs/specs/`".

## Checks

The planner looks for test, type check and lint commands in the project instructions, then in the manifests, then in CI, and lists them in the plan with their source. It never invents one.

If there is no command, `run-plan` asks you. You can go on without one; the result is then `NOT-VERIFIED` at best.

| Result | Meaning |
|---|---|
| `DONE` | All checks green, spec met, no architecture issue |
| `DONE-WITH-GAPS` | Nothing broken, but something to look at: a partly met or unprovable requirement, a smell, no written architecture rules |
| `NOT-VERIFIED` | A check was not run |
| `STOPPED` | Unfinished work, a red check, an unmet requirement or a broken rule |

## The hook

A `PostToolUse` hook runs after every `Agent`, `Write` and `Edit` call in every project where the plugin is enabled. It writes only when the call names a `spec.md` or `plan.md` made by this workflow, and then appends one line to `ledger.jsonl` next to it: time, session and agent ids, branch, commit, stage, agent name, plugin version. No prompts, code or absolute paths. It never blocks a call.

Commit `ledger.jsonl` with the feature if the team wants shared retrospectives; otherwise add it to `.gitignore`. The hook cannot be switched off alone: disable the plugin, or set `"disableAllHooks": true`, which stops every hook you have.

## Which version ran

- **Per feature:** `plugin` and `plugin_version` in `ledger.jsonl`. The hook reads them from the copy of the plugin that is loaded, so after an update without a reload you see the old version, which is the one still running. This covers `sdd-engineering` only.
- **Per session, dependencies included:** Claude Code's own telemetry. The OpenTelemetry event `claude_code.plugin_loaded` carries `plugin.name` and `plugin.version`. It needs `CLAUDE_CODE_ENABLE_TELEMETRY=1`, a logs exporter (`OTEL_LOGS_EXPORTER`) and `OTEL_LOG_TOOL_DETAILS=1`; without the last one, names and versions of third-party plugins are left out. That variable also logs tool parameters such as Bash commands, so choose the exporter with care.
- **Installed, not necessarily active:** `claude plugin list --json`.

## Rights and limits

| Agent | Tools | Not available |
|---|---|---|
| `implementation-planner` | Read, Grep, Glob, Write, Edit, Skill | Bash, Agent, web |
| `implementer` | Read, Grep, Glob, Edit, Write, Bash, Skill | Agent, web |
| `test-writer` | Read, Grep, Glob, Edit, Write, Bash, Skill | Agent, web |
| `plan-verifier` | Read, Grep, Glob, Bash, Skill | Write, Edit, Agent, web, MCP |

What is an instruction and not a technical barrier:

- `allowed-tools` of a skill only skips the permission prompt for the listed tools. Every other tool stays available under your permission settings. That `spec-creator` writes only into the feature folder is an instruction.
- `plan-verifier` has no Write or Edit, but Bash could change a file; its prompt forbids that.
- `implementer` must not touch tests and `test-writer` must not touch source code by instruction. `run-plan` compares what they report with `git status`.

The plugin commits nothing, pushes nothing and needs no credentials.

Versions: [COMPATIBILITY.md](COMPATIBILITY.md), [CHANGELOG.md](CHANGELOG.md).
