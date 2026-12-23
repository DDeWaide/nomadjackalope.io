#!/bin/bash
# waits for a file, or gives up after N seconds
for i in $(seq 1 $(( $2 / 5 ))); do [ -e "$1" ] && exit 0; sleep 5; done; exit 1
