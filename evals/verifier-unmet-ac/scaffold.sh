#!/usr/bin/env bash
. "$(dirname "$0")/../_lib/setup.sh"
fixture
feature customer-filter
commit "Orders library with an approved plan" base
files built
commit "Filter orders by customer"
