# Compatibility

| Needs | Version | Why |
|---|---|---|
| Claude Code | 2.1.139 or newer | The hook uses the `args` field (exec form) |
| Node.js | 22 or newer, on `PATH` | The hook and the metrics script of `workflow-retro` |
| Git | any | `run-plan` and the reviewers compare changes with a base ref |
| Dependencies | `engineering-paved-path`, `research-tools`, `architecture-review`, each `^1.0.0` | Installed automatically |

Checked with Claude Code 2.1.358 on Windows, and through the evals on Ubuntu under WSL2. Older versions and other systems are not tested.

Without Node on `PATH` the workflow still runs, but every matching tool call reports a hook error and
no ledger is written.

Running the evals needs Claude Code 2.1.269 or newer (`claude plugin eval`).
