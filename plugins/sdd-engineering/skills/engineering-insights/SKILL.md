---
name: engineering-insights
description: Reads and records engineering lessons in INSIGHTS.md files - dead ends, library quirks, recurring errors, non-obvious conventions. Use when the user wants to capture, note or look up such a lesson, when a workflow hands over insight candidates, or when the project already has an INSIGHTS.md and the task hit something worth keeping. Not for explaining a topic, and not for general notes, docs or changelogs.
---

# Engineering Insights

Lessons live in the root `INSIGHTS.md`. A project may also keep an `INSIGHTS.md` inside a module (a package, crate, app or top-level source folder) for lessons of that module alone. Record only what a cold reader of the code would not know.

## Scope

Every insight lives in exactly one file.

- **`<module>/INSIGHTS.md`** — the lesson applies inside that module alone, and the file already exists.
- **Root `INSIGHTS.md`** — everything else: lessons for 2+ modules, repo tooling, CI, and modules without a file of their own.

A module entry never restates or links a root entry: the root file is always read. When a module entry turns out to apply to a second module, **move** it to root and delete it from the module file.

## Steps

### 1. Resolve modules

Map every path the prompt names or the task touched to its module.
Done when you have the list: root `INSIGHTS.md` plus each `<module>/INSIGHTS.md` that exists.

### 2. Read

Read each file whole, root first. No `INSIGHTS.md` in the project at all → tell the user and ask whether to create the root file; create it from [Template](references/TEMPLATE.md) only after a yes. Never create a module file on your own.
Treat entries as high-confidence guidance. When an entry contradicts the code, the code wins: note the entry for correction.
Done when every resolved file has been read end to end.

### 3. Capture during work

Keep a running list of candidates whenever a section trigger below fires. Record the evidence at the moment you see it (`file:line`, the command, the exact error text) — it is gone later.

### 4. Write

1. Re-read each file; it may have changed during the session.
2. Pass every candidate through the gate. It must pass all six:
   - **Not obvious** — someone reading the code would not see it. If it would be obvious to anyone reading the code, drop it.
   - **Cold-actionable** — an agent reading only this entry knows what to do, without follow-up digging.
   - **Evidenced** — cites `file:line`, a command, or an error text.
   - **New** — no entry in *any* insights file already says it: search all of them for the key term. When a similar entry exists, extend or correct it in place; when it sits in the wrong file per Scope, move it.
   - **Not already documented** — absent from the project's instructions and docs.
   - **Placed** — target file chosen by Scope.
3. Apply corrections: rewrite or delete entries the session proved wrong; move answered Open Questions into their proper section.
4. Write the survivors into their sections. In each file that gained or changed an entry, add one Session Notes line.
5. End the final reply with one line per file: `INSIGHTS <root|module>: <what was added/changed/moved>` or `INSIGHTS <root|module>: nothing new`.

Done when every candidate is written, merged, or consciously dropped, and the reply carries the INSIGHTS line.

## Sections

| Section | Belongs here | Trigger |
|---|---|---|
| What Works | An approach that solved a non-trivial problem here, and the context it worked in | A fix or design landed after a less obvious path |
| What Doesn't Work | A dead end, with why it failed — the most valuable section, and the one most often skipped | You reverted, abandoned, or rewrote an approach |
| Codebase Patterns | An unwritten convention or architectural decision, with its reason | You matched existing code and the "why" was not written down |
| Tool & Library Notes | A dependency quirk, version-specific behaviour, CLI gotcha | A library or tool behaved differently from its docs or your expectation |
| Recurring Errors & Fixes | Exact error text → cause → fix | Same error seen twice, or an error whose cause was far from its message |
| Session Notes | `- YYYY-MM-DD — <what was done> → <entries produced>` | Only alongside another entry |
| Open Questions | An unverified hypothesis or unresolved oddity | You suspect something but could not confirm it |

## Entry format

```
- **<imperative rule>** — <why / context>. Evidence: <file:line | command | error text>. (YYYY-MM-DD)
```

One bullet per insight. Lead with the rule so the entry is findable by grep.

## Quality bar

The test: an agent reads it cold and *knows what to do*.

| Bad (noise) | Good (actionable) |
|---|---|
| "Promises can be tricky" | "**Use `Promise.allSettled()` in batches of 10 for the ingest pipeline** — `Promise.all()` times out past 30 items." |
| "Careful with async" | "**Keep checkout state in the Zustand store (`cartStore.ts`)** — three components share the cart; local state desyncs them." |

Gate example: "Error instances from two copies of a library fail `instanceof`, match by shape" is a good insight, and it fails **Not already documented** when the module's instructions already say so. Drop it.

## Hygiene

- Hypotheses live in Open Questions until verified; What Works holds only confirmed results.
- Entries hold no secrets, tokens, or customer data.
- When a file passes ~150 lines: merge duplicates, delete entries for removed code, and promote stable, frequently relevant entries to the project instructions, after asking the user (replace the entry with a one-line link to its new home).
- After a dependency upgrade touching a Tool & Library Note, re-verify that note.
