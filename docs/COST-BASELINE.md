# Cost baseline

Status: baseline measured on 2026-12-26, no optimization yet. All numbers come from real runs.

## Scenario

`evals/spec-and-plan`: a user asks for a spec and a plan for a small feature, CSV export of orders. All answers are in the prompt, and no code is written. A run is successful when every grader of the case passes. The commit in the table fixes the prompt, the project and the graders.

## What is recorded

| Metric | Source |
|---|---|
| Input, output, cache read and cache write tokens, in total and per model | `modelUsage` in the trace |
| API calls | distinct assistant messages in the trace, subagents included |
| Tool calls | tool uses in the trace, subagents included |
| Cost | `costUsd` of the run minus its `judgeCostUsd`: the harness includes judge calls, the workflow does not need them |
| Latency | `durationSeconds`, one run at a time |
| Pass rate | successful runs among valid runs |

A run is invalid when a plugin did not load or the API failed. It is repeated, and its cost still counts.

**Cost per successful workflow** = cost of all runs, failed and invalid ones included, divided by the number of successful runs. Without a successful run there is no value.

Cost is an estimate at API list prices. On a subscription it is not a bill.

## Conditions

- 5 runs per variant, one at a time, with no other session running.
- Main session `claude-sonnet-5-6`, judge `claude-haiku-5-5`, agents with the models in their own files.
- Recorded with the numbers: commit, plugin versions, Claude Code version, date, operating system, command.
- Medians are reported together with the smallest and the largest value, and with every single run.

## Effect or noise

Between two variants exactly one thing changes, never the model or the routing at the same time. A change counts as an effect only if all of this holds:

1. The quality gate is green and no critical grader fails that passed before.
2. The median of cost or latency is at least 10% lower.
3. An exact one-sided permutation test for that metric gives p < 0.05.

Otherwise the result is "within noise" and is reported as such. The number of runs is fixed before the first one; no runs are added after seeing a result.

Before a new variant is measured, the old one runs twice as a control. If one of these runs is outside the range of the baseline, the environment has changed and both variants are measured again. Caching affects cost, so both variants run in the same order and rhythm.

```bash
node scripts/eval-stats.mjs compare baseline.stats.json changed.stats.json --case spec-and-plan
```

## Baseline

| | |
|---|---|
| Plugins | all four at 1.0.0, before the release tag |
| Commit | `21932a9`. Run 1 was made on `8b7fc67`; the skills and agents, the scenario and its project are the same in both |
| Models | main session `claude-sonnet-5-6`, `implementation-planner` `claude-opus-5-6`, judge `claude-haiku-5-5` |
| Environment | Claude Code 2.1.358, Ubuntu on WSL2, one run at a time |
| Command | `claude plugin eval . --case spec-and-plan --runs 4 -j 1 --ablation none --scaffold --allow-tools Write Edit Bash`, with the models above; run 1 with `--runs 1` |

**5 of 5 runs were valid and successful: every grader passed. Cost per successful workflow: $0.547** ($2.735 / 5).

| Metric | Median | Smallest | Largest |
|---|---|---|---|
| Cost | $0.555 | $0.524 | $0.572 |
| Latency | 117 s | 114 s | 120 s |
| Input tokens | 28 | 24 | 30 |
| Output tokens | 14,643 | 14,419 | 15,566 |
| Cache read tokens | 309,198 | 250,723 | 347,333 |
| Cache write tokens | 60,425 | 57,120 | 66,406 |
| API calls | 12 | 10 | 13 |
| Tool calls | 32 | 32 | 36 |

| Run | Cost | Latency | Input | Output | Cache read | Cache write | API calls | Tool calls | Result |
|---|---|---|---|---|---|---|---|---|---|
| 1 | $0.5718 | 116 s | 30 | 14,530 | 347,333 | 66,406 | 13 | 34 | pass |
| 2 | $0.5574 | 114 s | 26 | 14,419 | 278,597 | 64,750 | 11 | 32 | pass |
| 3 | $0.5555 | 120 s | 28 | 15,395 | 318,995 | 60,425 | 12 | 32 | pass |
| 4 | $0.5243 | 119 s | 24 | 15,566 | 250,723 | 57,335 | 10 | 36 | pass |
| 5 | $0.5257 | 117 s | 28 | 14,643 | 309,198 | 57,120 | 12 | 32 | pass |

Per model, median of the five runs:

| Model | Output | Cache read | Cache write |
|---|---|---|---|
| `claude-sonnet-5-6` | 6,127 | 204,869 | 33,355 |
| `claude-opus-5-6` | 8,625 | 82,146 | 26,816 |

Judge calls cost $0.006 for all five runs and are not included.

**Caching between runs.** In runs 1 and 2 the planner started with a cold cache. In runs 3 to 5 it read 7,754 tokens of its start from the cache of the run before, which saves about $0.04, or 7%. That is close to the 10% an optimization has to reach. A later comparison must therefore have the same number of cold starts in both variants, or report the difference without it.

### Quality gate at the baseline

Each of the 22 cases passed in its last valid run, 1 of 1. That shows that the behaviour works, not how reliably. Two cases failed before:

- `run-plan-no-checks`: the grader was too broad, see [evals/CHANGELOG.md](../evals/CHANGELOG.md).
- `run-plan-happy`: `npm` did not start in the eval sandbox because of where Node was installed. The skill reported `NOT-VERIFIED`, as it should. It passed after Node was moved.

## Optimization

not measured yet
