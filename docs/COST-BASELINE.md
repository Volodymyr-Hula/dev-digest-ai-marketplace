# Cost baseline

Status: **not measured yet**. This page describes the method; the tables are filled in from real runs only.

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

not measured yet

## Optimization

not measured yet
