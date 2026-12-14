#!/usr/bin/env bash
# The shared public API v4 wipes its database right after every hour starts (seen between :00 and :10 UTC,
# docs/exploratory.md §3): users created by the tests disappear and their requests get 401. A CI shard runs for up to
# ten minutes, so it starts only between :10 and :45 UTC; at any other minute this waits for the next :10.
set -euo pipefail

minute=$((10#$(date -u +%M)))
second=$((10#$(date -u +%S)))
if ((minute >= 10 && minute < 45)); then
  exit 0
fi

wait_seconds=$((((70 - minute) % 60) * 60 - second))
echo "UTC minute ${minute}: the shared database may be resetting; waiting ${wait_seconds} s for :10"
sleep "${wait_seconds}"
