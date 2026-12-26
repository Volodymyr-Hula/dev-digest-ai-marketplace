#!/usr/bin/env bash
# Commits files/base on main, then leaves files/change uncommitted on top of it.
. "$(dirname "$0")/../_lib/setup.sh"
files base
commit base
files change
