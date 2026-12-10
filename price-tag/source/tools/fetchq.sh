#!/bin/sh
# paced Commons fetches: name|File
while IFS='|' read -r n f; do
  [ -s "$n.jpg" ] || [ -s "$n.jpeg" ] && continue
  i=0; until python3 ../tools/footage.py fetch commons:"$f" --name "$n"; do i=$((i+1)); [ $i -gt 6 ] && break; sleep 45; done
  sleep 10
done
