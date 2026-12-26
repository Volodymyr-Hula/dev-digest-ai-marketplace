<!-- planner-plan -->
# Plan — Filter orders by customer
Spec: spec/customer-filter/spec.md (SPEC-01)

## Coverage
| AC / EC / NFR | Tasks | Test |
|---|---|---|
| AC-001 | T-001, T-002 | `src/domain/filter-by-customer.test.ts`, `src/services/order-service.test.ts` |
| AC-002 | T-001 | `src/domain/filter-by-customer.test.ts` |
| AC-003 | T-001 | `src/domain/filter-by-customer.test.ts` |
| EC-01 | T-002 | `src/services/order-service.test.ts` |

## Context
- `src/services/order-service.ts:8`: "async listOrders(): Promise<Order[]> {" returns all orders, newest first.
- `src/domain/order.ts:3`: "customer: string;" holds the name.

## Constraints
- Domain files import only domain files (`docs/architecture.md:5`). Services never import adapters (`docs/architecture.md:7`).

## Assumptions
None.

## Open questions
None.

## Design
- **Affected files:** `src/domain/filter-by-customer.ts` (create): the pure filter. `src/services/order-service.ts` (modify): optional argument.
- **Contracts:** None.
- **Flow:** the service lists, filters when a customer is given, then sorts.

## Checks
| Command | Covers | Source |
|---|---|---|
| `npm test` | unit tests | `AGENTS.md:6` |
| `npm run typecheck` | types | `AGENTS.md:6` |

## Tasks
- [ ] **T-001** [domain] Add `filterByCustomer(orders: Order[], customer: string): Order[]`
  - Files: `src/domain/filter-by-customer.ts`
  - Covers: AC-001, AC-002, AC-003
  - Check: `npm run typecheck` exits 0
- [ ] **T-002** [services] Let `listOrders` take an optional `{ customer?: string }` and use the filter
  - Files: `src/services/order-service.ts`
  - Covers: AC-001, EC-01
  - Check: `npm test` and `npm run typecheck` exit 0

## Test plan
- `src/domain/filter-by-customer.test.ts`: only that customer's orders; other letter case; no match gives an empty list.
- `src/services/order-service.test.ts`: with a customer the result is filtered and newest first; without one it is the full list.

## Risks
None.

## Deviations
None
