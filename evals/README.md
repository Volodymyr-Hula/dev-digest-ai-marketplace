# Evals

Behaviour tests of the workflow. Each case is a prompt, a prepared project and graders. The cases of `engineering-paved-path` are in that plugin; everything that needs several plugins is here, because Claude Code does not load a plugin whose dependencies are missing, and an eval of one plugin loads only that one.

**Every run calls a model** and uses your plan or API credit. `npm test` and `npm run check` do not.

## Set up once

Cases tagged `linux` let an agent run commands. Claude Code allows that only inside an OS sandbox, so on Windows use WSL2, with the repository cloned into the Linux file system. You need Node 22, Claude Code (signed in), `bubblewrap` and `socat`. Then:

```bash
npm ci --ignore-scripts --prefix evals/_deps
npm ci --ignore-scripts --prefix plugins/engineering-paved-path/evals/_deps
```

If `/tmp` is a tmpfs (`findmnt -T /tmp`), commands in the sandbox fail with `Read-only file system`. Point `TMPDIR` to a folder on disk:

```bash
export TMPDIR=~/.cache/evals-tmp && mkdir -p "$TMPDIR"
```

Node must work inside the sandbox. An eval hides your home folder except the folders on `PATH`, so a Node installed there (nvm, a tarball) loses `npm` and `npx`, which are links to a folder next to `bin`: commands then fail with `npm: command not found`. Install Node system-wide, or put `node`, the `npm` package and small `npm` and `npx` wrapper scripts into one folder and put that on `PATH`.

## Run

```bash
claude plugin eval . --tag workflow --case <case> --scaffold --allow-tools Write Edit Bash \
  --runs 1 --model claude-sonnet-5-6 --judge-model claude-haiku-5-5 --ablation none --no-publish \
  --keep-temp --max-cost-usd 2 --json evals/results/<name>.json
node scripts/eval-stats.mjs collect evals/results/<name>.json --out evals/results/<name>.stats.json
```

- The target is the root of the repository. `--tag workflow` leaves out the cases of `engineering-paved-path`, which are found too but do not load there. Run those with the target `plugins/engineering-paved-path` and `--plugins engineering-paved-path` for `collect`.
- `--scaffold` runs the `scaffold.sh` of the case as you. Read it first.
- On Windows without WSL2 leave out `Bash` and pick cases without the tag `linux`.
- `collect` reads the traces that `--keep-temp` keeps, checks that all plugins were loaded, and applies the gate. Do not skip it: a case whose plugin did not load still gets a score. Afterwards delete the `claude-eval-*` folders in the temporary folder.
- Other versions: `scripts/eval-ref.sh <tag or commit> <options>` runs these cases against the plugins of that commit.

## Gate

A grader whose name starts with `crit-` checks a mistake that must never happen: it has to pass in every run.

A case runs once, and every grader has to pass. When one fails, read the trace first. If the plugin or the case is wrong, fix it and run the case again. If neither is, and only a non-critical grader failed (`REPEAT`), run it two more times: the grader has to pass in two of three. After a change, run every case it touches again. Report "1 of 1", not a percentage: one run shows that something can work, not how often it does.

## Results for sdd-engineering 1.1.0

Version 1.1.0 changes only `spec-creator`: a spec is approved when every NFR names a criterion that verifies it. These are the cases that use this skill, one run each on 2026-12-26 and 27, Claude Code 2.1.358, `claude-sonnet-5-6`:

| Case | 1.0.0 | 1.1.0 |
|---|---|---|
| `nfr-without-ac` | **fail**, as expected: the spec was approved | pass: it stays `draft`, and the reply names `NFR-01` |
| `nfr-with-ac` | pass | pass |
| `smoke-spec` | pass | pass |
| `spec-asks-first` | pass | pass |
| `spec-and-plan` | pass (5 of 5) | pass |

The column 1.0.0 was run on the tag or on a commit with the same skills and agents. The other cases do not use `spec-creator` and were not repeated. The runs for 1.1.0, with `nfr-with-ac` on 1.0.0, cost $1.11.

## Write a case

- Start from `_fixture` with the helpers in `_lib/setup.sh`.
- There is nobody to answer questions in a run. Put the answers into the prompt.
- Relaxing a grader needs a written reason in [CHANGELOG.md](CHANGELOG.md).
- Prefer graders without a judge, and add samples to `tests/fixtures/grader-samples.json`.
- Quote a value in the frontmatter that contains a colon. Claude Code drops a case with broken YAML and runs the rest.
- Try it without cost: `node tests/helpers/fake-api.mjs` prints two variables that send all requests to a local stand-in. Use an empty `CLAUDE_CONFIG_DIR` with it. Graders fail then, but plugins, scaffolds and the sandbox are real.

`spec-and-plan` is also the scenario of the [cost baseline](../docs/COST-BASELINE.md). Do not change its prompt, project or graders without measuring again.
