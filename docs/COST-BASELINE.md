# Cost baseline

Status: baseline measured on 2026-12-26. One optimization tried on 2026-12-26 and 27: within noise, reverted. All numbers come from real runs.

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

This is the first baseline. The optimization below is compared with a second one, for the reason given there.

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

**Verdict: within noise.** The planner at `effort: medium` was 6% cheaper and 7% faster by the median. An effect needs at least 10%. The plans also lost some detail, so the change is reverted.

| | |
|---|---|
| Change | `effort: high` to `effort: medium` in `plugins/sdd-engineering/agents/implementation-planner.md`, nothing else |
| Commits | before: `ab154b9` (tag `sdd-engineering--v1.0.0`); after: `89fa4c5` |
| Dates | 2026-12-26 and 2026-12-27 |
| Models, environment, command | as in the baseline, with `--runs` 2 and 3 for 1.0.0, and 2, 3 and 1 for medium |

### Why 1.0.0 was measured again

The two control runs of 1.0.0 left the range of the first baseline. They cost $0.549 and $0.521 (range $0.524 to $0.572) and took 112 s and 109 s (range 114 to 120 s). By the rule above both variants had to be measured again. The two control runs and three more form the second baseline.

The plugins, the scenario and the models were the same as in the first baseline, yet the median cost went from $0.555 to $0.521, or -6%. Much of that is the cache: the second baseline has one cold planner start, the first has two. So conditions alone move the median as much as this change did.

### Before and after

Medians of 5 valid runs each, smallest and largest value in brackets.

| Metric | 1.0.0, `high` | `medium` | Change | p |
|---|---|---|---|---|
| Cost | $0.521 ($0.471-0.549) | $0.490 ($0.452-0.533) | -6.0% | 0.155 |
| Cost without the cold start effect | $0.512 ($0.471-0.528) | $0.474 ($0.445-0.496) | -7.4% | 0.024 |
| Latency | 112 s (105-117) | 104 s (93-108) | -7.1% | 0.012 |
| Output tokens | 14,366 | 13,096 | -8.8% | |
| Planner output tokens | 8,057 | 7,055 | -12.4% | |
| Cache read tokens | 297,741 | 275,631 | -7.4% | |
| Cache write tokens | 57,796 | 60,051 | +3.9% | |
| API calls | 12 | 11 | | |
| Tool calls | 32 | 29 | | |
| **Cost per successful workflow** | **$0.515** ($2.573 / 5) | **$0.507** ($2.537 / 5) | -1.4% | |

The cost per successful workflow of medium includes the invalid run ($0.070). Without it the value is $0.494, or -4.1%.

Latency, and cost without the cold start effect, pass the permutation test, so medium is probably a little cheaper and faster. Both stay under the 10% that was fixed before the runs.

| Run | Cost | Latency | Planner start | Output | Cache read | Cache write | API calls | Tool calls | Result |
|---|---|---|---|---|---|---|---|---|---|
| 1.0.0, 1 | $0.5491 | 112 s | cold | 14,418 | 297,741 | 63,226 | 12 | 41 | pass |
| 1.0.0, 2 | $0.5209 | 109 s | warm | 13,782 | 306,353 | 57,796 | 12 | 32 | pass |
| 1.0.0, 3 | $0.4714 | 105 s | warm | 13,372 | 243,008 | 52,505 | 10 | 27 | pass |
| 1.0.0, 4 | $0.5036 | 112 s | warm | 14,366 | 312,940 | 53,972 | 12 | 37 | pass |
| 1.0.0, 5 | $0.5281 | 117 s | warm | 14,818 | 280,790 | 58,021 | 11 | 31 | pass |
| medium, 1 | $0.5112 | 105 s | cold | 13,096 | 269,360 | 61,269 | 11 | 29 | pass |
| medium, 2 | $0.4896 | 104 s | warm | 13,586 | 275,631 | 54,233 | 11 | 34 | pass |
| medium, 3 | $0.4819 | 93 s | cold | 11,848 | 276,135 | 60,051 | 11 | 27 | pass |
| medium, 4 | $0.0697 | - | - | - | - | - | - | - | invalid: computer slept |
| medium, 5 | $0.5329 | 108 s | cold | 13,503 | 288,636 | 64,385 | 11 | 29 | pass |
| medium, 6 | $0.4521 | 97 s | warm | 12,447 | 263,584 | 53,327 | 10 | 17 | pass |

### Cold starts

1.0.0 had **1** cold planner start, medium had **3**. The plan was 2 and 2. The numbers differ for two reasons:

- The three later runs of 1.0.0 started about 3 minutes after the control runs, so the planner cache (5 minutes) was still alive. The script had no pause there, which was a mistake.
- The computer slept in the middle of the medium group, so the run after it started cold.

A cold start writes 7,754 tokens to the cache that a warm start reads. At $5 and $0.20 per million that is $0.037. The row "without the cold start effect" subtracts this amount from every run with a cold start. The verdict is the same with and without it.

### The invalid run

The computer slept from 17:58:47 on 2026-12-26 to 10:44:30 on 2026-12-27. Run 4 of medium had started at 17:58:45, and its next trace event is from 10:45:33 the next day. Its login had expired during the sleep, and it ended with an API error before any grader ran. The rule was fixed before the results were seen: this run is invalid whatever it shows, its cost counts, and one run replaces it right after the group. Run 6 is that replacement.

### Quality

All graders passed in all 10 valid runs. The change touches one other case that starts the planner, `plan-refuses-draft`: it was repeated once on medium and passed. The `run-plan`, `plan-verifier` and `workflow-retro` cases use ready-made files and never start the planner, so they were not repeated. **Quality gate: green.**

The ten plans were also read, by the author of the change and not blind:

| | `high` | `medium` |
|---|---|---|
| Every AC, EC and NFR of the spec has a task and a test | 5 of 5 | 5 of 5 |
| Correct check commands with their source | 5 of 5 | 5 of 5 |
| Same design: a pure domain function, prefix before quoting | 5 of 5 | 5 of 5 |
| Says that packages are not installed, so the checks need an install first | **5 of 5** | **2 of 5** |
| Points out that a formula in `id` stays unprotected by the spec | 4 of 5 | 2 of 5 |
| Length of the plan, median | 8,888 characters | 7,560 characters |

Medium did not lose requirements or checks. It lost side findings more often, and one of them matters in practice: without an install the checks of the plan do not start. No grader looks for this. Five plans per variant are too few to call it proven.

What this scenario cannot show: the feature is one pure function and every plan has one task. It says nothing about splitting work into tasks and waves, dependencies between modules, contradictions in a spec, or large code bases, where more reasoning would help most.

### Decision and spend

The change is reverted: the saving is under the threshold, and the plans were less thorough. The planner stays at `effort: high`.

Spent: **$5.24** of the approved $6.50. That is $2.58 for 1.0.0, $2.54 for medium with the invalid run, and $0.11 for `plan-refuses-draft`, judge calls included.
