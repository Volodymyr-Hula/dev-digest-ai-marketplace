#!/usr/bin/env bash
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
deps="$here/../_deps/node_modules"
[ -d "$deps" ] || { echo "missing tools, run: npm ci --ignore-scripts --prefix plugins/engineering-paved-path/evals/_deps" >&2; exit 1; }
cp -R "$here/files/." .
cp -R "$deps" .
printf '{ "name": "case", "private": true, "type": "module" }\n' > package.json
