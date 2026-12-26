# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [SemVer](https://semver.org/).

## 1.0.0 — unreleased

First version, extracted from DevDigest.

- `architecture-reviewer` agent. Rules come from the documents of the repository under review.
- Without written rules the verdict is `CLEAN` with an entry in `gaps`.
- Eval cases are in `evals/` of the marketplace repository, not in the plugin.
