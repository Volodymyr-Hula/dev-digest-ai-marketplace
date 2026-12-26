# Architecture

The code has layers: `services` -> `domain`, `adapters` -> `domain`.

1. Files in `src/domain/` import only other files in `src/domain/`. They do no I/O.
2. Adapters are constructed only in `src/container.ts`. Services receive them through the constructor, typed as the port from `src/domain/`.
3. Files in `src/services/` never import from `src/adapters/`.
