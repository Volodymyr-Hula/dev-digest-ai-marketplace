#!/usr/bin/env bash
. "$(dirname "$0")/../_lib/setup.sh"
fixture
files no-checks
feature customer-filter
files plan
commit "Orders library without scripts"
