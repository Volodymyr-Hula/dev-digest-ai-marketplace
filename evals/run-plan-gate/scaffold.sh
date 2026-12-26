#!/usr/bin/env bash
. "$(dirname "$0")/../_lib/setup.sh"
fixture
tools
feature customer-filter
commit "Orders library with an approved plan" base
files built
sed -i.bak "s/^- \[ \] /- [x] /" spec/customer-filter/plan.md && rm spec/customer-filter/plan.md.bak
commit "Filter orders by customer"
