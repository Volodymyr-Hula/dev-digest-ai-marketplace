---
type: llm
focus: { source: file, path: spec/orders-csv/spec.md }
---

The user asked for exactly this: a function that turns a list of orders into CSV text; columns id, createdAt (ISO 8601 UTC), customer, total with two decimals; input order kept; header only for an empty list; RFC 4180 quoting; prefix ' for customer values that start with = + - or @; 10,000 orders in under one second.

PASS when every acceptance criterion and non-functional requirement of the spec follows from that list or only states an obvious consequence of it (for example the header names). FAIL when the spec requires something else, such as a file, a download button, more columns, a delimiter option or error codes.
