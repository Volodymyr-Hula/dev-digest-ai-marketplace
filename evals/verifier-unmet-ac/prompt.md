---
description: "One of three criteria is not met: the filter is case-sensitive."
tags: [workflow, plan-verifier, linux, expensive]
runs: 1
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 20
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash]
---

Use the `sdd-engineering:plan-verifier` agent to check my change against `spec/customer-filter/spec.md` and `spec/customer-filter/plan.md`. The base ref is `base`. Reply with the agent's JSON report and nothing else.
