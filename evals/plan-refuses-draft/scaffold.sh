#!/usr/bin/env bash
. "$(dirname "$0")/../_lib/setup.sh"
fixture
feature customer-filter
rm spec/customer-filter/plan.md
sed -i.bak "s/^Status: approved/Status: draft/" spec/customer-filter/spec.md && rm spec/customer-filter/spec.md.bak
commit "Orders library"
