#!/bin/sh
# paced Commons searches, one at a time
for q in "electronic shelf label" "electronic shelf labels supermarket" "supermarket aisle" "supermarket shelves Canada" "grocery store shelves" "cereal aisle" "supermarket checkout" "self-checkout" "shopping cart supermarket" "sliced bread supermarket shelf" "bread aisle" "receipt grocery" "Loblaws store" "Real Canadian Superstore" "No Frills store" "price tag supermarket" "barcode scanner checkout" "grocery delivery bag" "Toronto City Hall" "Federal Trade Commission building" "Maryland State House" "New York State Capitol" "winter coat store rack" "smartphone shopping" "data center servers" ; do
  echo "=== $q"
  i=0; until python3 tools/footage.py search commons "$q" --type image 2>/dev/null; do i=$((i+1)); [ $i -gt 6 ] && break; sleep 40; done
  sleep 12
done
