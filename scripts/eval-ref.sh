#!/usr/bin/env bash
# Runs the eval cases of this working copy against the plugins of another commit or tag.
#
#   scripts/eval-ref.sh <ref> [options of `claude plugin eval`]
#   scripts/eval-ref.sh sdd-engineering--v1.0.0 --case smoke-spec --scaffold --allow-tools Write Edit
#
# The plugins come from <ref>, evals/ from here. Both live in a temporary worktree that is removed
# afterwards; the reports are copied to evals/results/<commit>/. This calls a model: set --max-cost-usd.
set -euo pipefail

[[ $# -ge 1 ]] || { sed -n '2,8p' "$0" >&2; exit 2; }
ref="$1"; shift
root="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
commit="$(git -C "$root" rev-parse --verify --quiet "$ref^{commit}")" || { echo "unknown ref: $ref" >&2; exit 2; }

parent="$(mktemp -d)"
tree="$parent/marketplace"
cleanup() {
  git -C "$root" worktree remove --force "$tree" >/dev/null 2>&1 || true
  rm -rf "$parent"
}
trap cleanup EXIT

git -C "$root" worktree add --quiet --detach "$tree" "$commit"
rm -rf "$tree/evals"
cp -R "$root/evals" "$tree/evals"
rm -rf "$tree/evals/results"

echo "plugins from $ref (${commit:0:7}), cases from the working copy" >&2
code=0
claude plugin eval "$tree" "$@" || code=$?

if [[ -d "$tree/evals/results" ]]; then
  mkdir -p "$root/evals/results/${commit:0:7}"
  cp -R "$tree/evals/results/." "$root/evals/results/${commit:0:7}/"
fi
exit "$code"
