#!/bin/sh
set -eu
root=$(cd "$(dirname "$0")/../.." && pwd)
OUT=${1:-$root/target/evaluation}
mkdir -p "$OUT"
OUT=$(cd "$OUT" && pwd)
paper=$root/docs/evaluation_cases/paper

test -f "$root/external/escher-ts/dist/index.js" || {
  echo "escher-ts を先にビルドする: pnpm --dir external/escher-ts install --frozen-lockfile && pnpm --dir external/escher-ts build" >&2
  exit 1
}
test -f "$root/web/pkg/refsyn_bg.wasm" || {
  echo "WebAssembly を先にビルドする: node web/scripts/build-wasm.mjs" >&2
  exit 1
}

node "$paper/mold/run.mjs" --timeoutMs 4000 --maxCost 20 --searchSizeFactor 3 --repeats 3 \
  --out "$OUT/mold.json" > "$OUT/mold.log" 2>&1
node "$paper/mold/run.mjs" --single-demo --timeoutMs 4000 --maxCost 20 --searchSizeFactor 3 --repeats 1 \
  --out "$OUT/one.json" > "$OUT/one.log" 2>&1
node "$paper/mold/run.mjs" --single-demo --only rotateLeft --timeoutMs 4000 --maxCost 20 --searchSizeFactor 3 --repeats 3 \
  --out "$OUT/one_rotateLeft.json" > "$OUT/one_rotateLeft.log" 2>&1

: > "$OUT/baseline.jsonl"
: > "$OUT/baseline_repeats.jsonl"
for mn in setAt:2 append:3 insertAfterAt:2 removeAt:3 concat:2 swapAdjacentAt:2; do
  m=${mn%%:*}
  n=${mn##*:}
  node "$paper/baseline/run.mjs" "$m" "$n" > "$OUT/baseline_$m.jsonl"
  cat "$OUT/baseline_$m.jsonl" >> "$OUT/baseline.jsonl"
  if node -e 'process.exit(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).success ? 0 : 1)' "$OUT/baseline_$m.jsonl"; then
    for _ in 2 3; do
      node "$paper/baseline/run.mjs" "$m" "$n" >> "$OUT/baseline_repeats.jsonl"
    done
  fi
  rm "$OUT/baseline_$m.jsonl"
done

node "$paper/baseline/heldout.mjs" "$OUT/baseline.jsonl"
node "$root/scripts/evaluation/compare_paper_table.mjs" "$OUT"
