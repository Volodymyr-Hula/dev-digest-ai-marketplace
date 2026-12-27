# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [SemVer](https://semver.org/).

## 1.1.0 — 2026-12-27

- `spec-creator` approves a spec only when every non-functional requirement names an acceptance criterion that verifies it (`Verified by: AC-NNN`). Otherwise the spec stays `draft`, and the skill names the requirement and proposes a criterion.
- Specs approved with 1.0.0 stay valid. The planner and the reviewer work as before.

## 1.0.0 — 2026-12-26

First version, extracted from DevDigest.

- Skills `spec-creator`, `run-plan`, `workflow-retro` and `engineering-insights`.
- Agents `implementation-planner`, `implementer`, `test-writer` and `plan-verifier`.
- A hook that records workflow steps and the plugin version per feature. It runs on Node and needs no `jq`.
- Eval cases are in `evals/` of the marketplace repository, not in the plugin.
