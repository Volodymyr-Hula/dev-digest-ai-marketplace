#!/usr/bin/env bash
# Commits files/base on main, then leaves files/change uncommitted on top of it.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cp -R "$here/files/base/." .
git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -q -m base
cp -R "$here/files/change/." .
