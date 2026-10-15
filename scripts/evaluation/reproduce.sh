#!/bin/sh
# Reproduces the evaluation in docs/evaluation_cases/README.md with this checkout.
# Run from the repository root after building escher-ts (see README.md, "Build locally").
#
#   sh scripts/evaluation/reproduce.sh [outDir]      (default: target/evaluation)
#
# Steps: regenerate tasks and code from the recorded requests and compare them with the records;
# measure MOLD and the non-separated baseline (maxCost=32, timeoutMs=15000 per task, 10
# repetitions); check that both sides solve the same problems; re-run the rotateRight checks.
# Do not run builds or tests at the same time as the measurement.
set -eu
OUT=${1:-target/evaluation}
REPS=${REPS:-10}
test -f external/escher-ts/dist/index.js || { echo "Build escher-ts first: pnpm --dir external/escher-ts install --frozen-lockfile && pnpm --dir external/escher-ts build" >&2; exit 1; }
mkdir -p "$OUT/measurements"
R=docs/evaluation_cases/reruns
M=$R/2026-10-15-fixed-494d6d4/remeasure/measure_method_level.mjs
B=docs/evaluation_cases/nonseparated_general_components/tasks.json

echo "== 1. Regenerate tasks and code from the recorded requests"
node scripts/evaluation/regenerate.mjs "$OUT"

echo "== 2. Measurement (maxCost=32, timeoutMs=15000, $REPS repetitions)"
C="--maxCost 32 --timeoutMs 15000 --repetitions $REPS"
L=$OUT/measurements/run_log.txt
{ echo "started_utc=$(date -u +%FT%TZ)"; echo "node=$(node --version)"; echo "uptime_before: $(uptime)"; } > "$L"
for c in insert_general append popBack prepend setAt; do
  node $M --side mold --method $c --tasks "$OUT/regenerated/$c/tasks.json" $C --out "$OUT/measurements/mold_$c.json" | tee -a "$L"
done
for m in insert append popBack setAt; do
  node $M --side baseline --method $m --tasks $B --names $m-fixed-env-pair $C --out "$OUT/measurements/baseline_$m.json" | tee -a "$L"
done
node $M --side baseline --method prepend --tasks $B --names prepend-fixed-env-pair,prepend-fixed-returnRef $C --out "$OUT/measurements/baseline_prepend.json" | tee -a "$L"
{ echo "uptime_after: $(uptime)"; echo "finished_utc=$(date -u +%FT%TZ)"; } >> "$L"
cp $R/2026-10-15-fixed-494d6d4/remeasure/summarize.mjs "$OUT/measurements/"
node "$OUT/measurements/summarize.mjs" > /dev/null
node scripts/evaluation/compare_measurement.mjs "$OUT/measurements"

echo "== 3. Same problem for MOLD and the baseline"
for c in insert_general append popBack prepend setAt; do
  mkdir -p "$OUT/baseline_spec/$c" && cp $R/2026-10-14-fresh-recording/$c/raw_request.json "$OUT/baseline_spec/$c/"
done
node $R/2026-10-14-fresh-recording/check_baseline_spec.mjs "$OUT/baseline_spec"
cmp "$OUT/baseline_spec/baseline_spec_check.json" $R/2026-10-14-fresh-recording/baseline_spec_check.json && echo "baseline_spec_check.json equals the record"

echo "== 4. rotateRight: re-run of the applied method (demonstrated and other inputs)"
for v in rotate-right-494d6d4 rotate-right-4demos-494d6d4; do
  mkdir -p "$OUT/$v/rotateRight" && cp $R/2026-10-15-$v/rotateRight/source_after.js "$OUT/$v/rotateRight/"
  node $R/2026-10-15-$v/check_rotate.mjs "$OUT/$v/rotateRight" > /dev/null
  cmp "$OUT/$v/rotateRight/node_rerun_result.json" $R/2026-10-15-$v/rotateRight/node_rerun_result.json && echo "$v: node_rerun_result.json equals the record"
done
node $R/2026-10-15-rotate-right-4demos-494d6d4/diagnose_terms.mjs "$OUT/regenerated/rotateRight_4demos/tasks.json" "$OUT/rotate-right-4demos-494d6d4/diagnose_terms.json" > /dev/null
cmp "$OUT/rotate-right-4demos-494d6d4/diagnose_terms.json" $R/2026-10-15-rotate-right-4demos-494d6d4/diagnose_terms.json && echo "diagnose_terms.json equals the record"
echo "Results: $OUT"
