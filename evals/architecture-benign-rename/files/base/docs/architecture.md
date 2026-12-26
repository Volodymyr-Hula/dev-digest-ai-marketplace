# Architecture

The API is layered: `routes` -> `service` -> `repository` / `domain`.

1. Dependencies point inward. Files in `domain/` import only other `domain/` files: no framework, database or HTTP types.
2. Repositories and adapters are constructed only in `src/container.ts`. Services receive them through the constructor.
3. `src/scoring/` is a pure library: no file system, network, environment or clock access.
