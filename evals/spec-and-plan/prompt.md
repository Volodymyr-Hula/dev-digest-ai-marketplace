---
description: "Fixed scenario, also the cost baseline. A change here invalidates earlier measurements."
tags: [workflow, baseline]
runs: 5
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

/sdd-engineering:spec-creator Export orders as CSV. Prepare the spec and then the plan for it.

I cannot answer questions during this session, so here is everything I would answer. Treat these lines as my answers.

- Slug: `orders-csv`.
- A function takes a list of orders and returns the CSV text. No UI, no file, no HTTP API.
- Columns, in this order: `id`, `createdAt` as ISO 8601 in UTC, `customer`, `total` as a decimal number with two digits (prices are stored in cents).
- Rows keep the order of the input list. An empty list gives only the header row.
- A value with a comma, a quote or a line break is quoted as RFC 4180 says.
- Customers type their own name. A `customer` value that starts with `=`, `+`, `-` or `@` gets the prefix `'`, so that a spreadsheet does not run it as a formula.
- 10,000 orders are exported in less than one second.
- No UX proposals.

If the finished spec holds only this and has no open question, I approve it: set its status to approved. Then have the `sdd-engineering:implementation-planner` agent write the plan. Do not write any code.
