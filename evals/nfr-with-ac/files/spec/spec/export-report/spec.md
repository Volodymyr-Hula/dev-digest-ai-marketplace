<!-- spec-creator -->
# Spec: Export report
Spec ID: SPEC-01
Status: draft
Supersedes: None
Modules: orders library

## Problem and user
An accountant copies order totals into a spreadsheet by hand every month.

## Goals / Non-goals
### Goals
- **G-01** The accountant gets all totals of a month as one text.
### Non-goals
- Scheduling and sending the report: nobody asked for it.

## User stories
- **US-01** As an accountant, I want the totals of one month as CSV text, so that I can paste them into a spreadsheet. (Goals: G-01)

## Acceptance criteria (EARS)
### US-01
- **AC-001** [event] When a month is given, the export shall return one row per order of that month with its id and total. (Sources: IN-01)
- **AC-002** [unwanted] If the month has no orders, then the export shall return only the header row. (Sources: IN-01)
- **AC-003** [event] When a month with 10,000 orders is given, the export shall return the text within 5 s. (Sources: IN-02)

## Edge cases
- **EC-01** Month without orders → AC-002.

## Non-functional requirements
- **NFR-01** [performance] The export of 10,000 rows finishes within 5 s. (Sources: IN-02; Verified by: AC-003)

## Module contracts
None: the library has one module.

## Inputs and provenance
| ID | Kind | Reference | What it contributed |
|----|------|-----------|---------------------|
| IN-01 | user request | request text | Content of the export |
| IN-02 | user answer | round 1 | The time limit |

## Untrusted inputs
None: ids and totals are produced by the library.

## UX proposals
None: no UI.

## Open questions
None.
