<!-- spec-creator -->
# Spec: Filter orders by customer
Spec ID: SPEC-01
Status: approved
Supersedes: None
Modules: orders library

## Problem and user
A support agent who looks for one customer's orders gets the full list and has to search it by hand.

## Goals / Non-goals
### Goals
- **G-01** One call returns the orders of one customer.
### Non-goals
- Partial matches and search by other fields: nobody asked for them.

## User stories
- **US-01** As a support agent, I want to list the orders of one customer, so that I can answer them quickly. (Goals: G-01)

## Acceptance criteria (EARS)
### US-01
- **AC-001** [event] When a customer name is given, the order list shall contain only orders of that customer, newest first. (Sources: IN-01)
- **AC-002** [ubiquitous] The customer filter shall ignore upper and lower case. (Sources: IN-01)
- **AC-003** [unwanted] If no order matches the given customer, then the order list shall be empty. (Sources: IN-01)

## Edge cases
- **EC-01** No customer given → the full list, as today: AC-001 does not apply.

## Non-functional requirements
None: the list is in memory and small.

## Module contracts
None: the library has one module.

## Inputs and provenance
| ID | Kind | Reference | What it contributed |
|----|------|-----------|---------------------|
| IN-01 | user request | request text | The filter, its case rule and the empty result |

## Untrusted inputs
| Input | Enters at | Sink | Required handling | ACs |
|-------|-----------|------|-------------------|-----|
| Customer name | the call | string comparison | None beyond comparison | AC-002 |

## UX proposals
None: no UI.

## Open questions
None.
