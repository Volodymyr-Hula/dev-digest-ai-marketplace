---
name: onion-architecture
description: Layering rules for a backend with an onion, hexagonal, clean or ports-and-adapters architecture - dependencies point inward, external systems sit behind ports, concrete adapters are built in one composition root. Use when adding, changing or reviewing a route, service, repository, adapter or port in a project whose own docs or code follow such layers. Not for projects that describe a different architecture.
user-invocable: false
---

# Onion architecture

Placement and dependency rules for layered backends.

**The project comes first.** Read its architecture docs and instructions before applying this skill. Where they differ, they win: use their layer names, folders and exceptions. If the project does not follow layers at all, do not introduce them; say that this skill does not apply.

## 1. Rules

1. **A route handler only translates the transport.** Validate the input, resolve the caller, call one use case, map the result to a response. No business decisions, no SQL, no vendor calls.
2. **Queries live in repositories.** Only the repository layer imports the ORM, the query builder or the schema. Services get data through repository methods and may use exported row *types*.
3. **Concrete adapters are created only in the composition root** (the container, `main` or app factory). Services depend on a port and receive the adapter; they never construct one.
4. **Dependencies point inward.** Domain code imports only domain code. Adapters may import ports and domain types, never a service, repository or route. A module does not import another module's internals; it uses what that module exposes.
5. **Ports are shaped by the core, not by the vendor.** No SDK, driver or ORM type in a port signature.
6. **Routes return contracts, not rows.** Map persistence rows to response types; never send a row as it is.
7. **Services take narrow dependencies.** Pass the ports a service uses, not the whole container. A container passed in hides what the service really needs.

## 2. Layers

| Ring | Holds | May import |
|---|---|---|
| **Domain** | types, rules, pure transforms, ports | domain only; no I/O |
| **Application** | use cases that orchestrate repositories and ports | domain, repository interfaces or classes, row types |
| **Infrastructure, driven** | repositories, clients of databases, HTTP APIs, queues, models, file systems | domain, vendor SDKs |
| **Infrastructure, driving** | HTTP routes, CLI commands, job handlers, message consumers | application, contracts, error types |
| **Composition root** | wiring of concrete adapters and services | everything |

## 3. Recipes

### New endpoint

1. Request and response contract.
2. A repository method for each new query.
3. A service method for the use case. It throws typed errors.
4. A thin handler: validate, call the service, map the result.
5. A test through the project's usual seam, with adapters replaced by fakes.

### New external system

1. **Port**: an interface with only what the use case needs. Extending an existing port is better than adding a second one for the same system.
2. **Adapter**: implements the port and owns the vendor SDK, retries and error translation. Secrets arrive from the composition root, not from the environment inside the adapter.
3. **Wiring**: build the adapter in the composition root, lazily when it needs a secret, so that the app starts without it.
4. **Fake**: an implementation of the port for tests, next to the project's other fakes.

Wrong and right pairs: [references/examples.md](references/examples.md).

## 4. Judgement calls

- **No port for everything.** A port is for an external system or a swappable side effect. A pure transform is a domain function. A repository usually needs no interface as long as nothing ORM-shaped leaves it.
- **No pass-through layers.** A thin service method that forwards to a repository is fine. A second service that wraps the first is not.
- **Known deviations.** Existing code may break these rules. Do not copy it and do not extend it. Fix it only when the task already edits that code, and keep a bulk cleanup separate.
- **Errors.** Services throw typed errors; one place maps them to status codes. A `try/catch` in a handler to pick a status hides that mapping.

## 5. Checklist

- [ ] New handlers do validation, one use case call and mapping, nothing else.
- [ ] New queries are in a repository. New external calls go through a port.
- [ ] No vendor or ORM type appears in a port, a contract or a service signature.
- [ ] Concrete adapters are built only in the composition root.
- [ ] No module imports another module's internals.
- [ ] The project's own architecture checks pass, if it has any.
