# Helpers for scaffold.sh of the cases. Source it first:
#   . "$(dirname "$0")/../_lib/setup.sh"
# A scaffold starts in the empty workspace of a run, without network and without your environment.
set -eu
case_dir="$(cd "$(dirname "$0")" && pwd)"
evals_dir="$(cd "$case_dir/.." && pwd)"

# The shared example project.
fixture() { cp -R "$evals_dir/_fixture/." .; }

# Vitest and TypeScript, for cases in which commands run.
tools() {
  [ -d "$evals_dir/_deps/node_modules" ] || { echo "missing tools, run: npm ci --ignore-scripts --prefix evals/_deps" >&2; exit 1; }
  cp -R "$evals_dir/_deps/node_modules" .
}

# A prepared feature: spec, plan and, with "built", its code.
feature() { mkdir -p spec; cp -R "$evals_dir/_features/$1/spec/." spec/; }

# Files of the case itself.
files() { cp -R "$case_dir/files/$1/." .; }

# Commits everything so far; the tag "base" marks it.
commit() {
  git init -q -b main .
  # The eval sandbox puts placeholders for protected files into the workspace. In a real project they do
  # not exist, and run-plan would rightly ask about them as changes that are not part of the plan.
  printf '%s\n' .eval-artifacts .claude/ .bashrc .bash_profile .zshrc .zprofile .profile .gitconfig .gitmodules \
    .ripgreprc .mcp.json .vscode .idea >> .git/info/exclude
  git add -A
  git -c user.name=eval -c user.email=eval@example.com commit -q -m "$1"
  [ "${2-}" = "" ] || git tag "$2"
}
