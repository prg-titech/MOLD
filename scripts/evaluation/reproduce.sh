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
#
# Exits non-zero as soon as a step fails or a result does not match. REPS=<n> other than 10 runs
# a tooling check only, which is reported as such and is not a reproduction.
#
# POSIX sh: no pipefail, and set -e does not stop on a failure inside "a && b" or before "|",
# so each command that may fail stands alone or is checked explicitly.
set -eu
OUT=${1:-target/evaluation}
REPS=${REPS:-10}
test -f external/escher-ts/dist/index.js || { echo "Build escher-ts first: pnpm --dir external/escher-ts install --frozen-lockfile && pnpm --dir external/escher-ts build" >&2; exit 1; }
mkdir -p "$OUT/measurements"
R=docs/evaluation_cases/reruns
M=$R/2026-10-15-fixed-494d6d4/remeasure/measure_method_level.mjs
B=docs/evaluation_cases/nonseparated_general_components/tasks.json

fail() { echo "reproduce: FAILED: $*" >&2; exit 1; }
# same <produced> <record> <what>: the produced file must equal the record byte for byte.
same() {
  if cmp "$1" "$2"; then echo "$3 equals the record"; else fail "$3 differs from the record ($1, $2)"; fi
}
# logged <command...>: runs the command, then shows its output and appends it to the run log.
logged() {
  "$@" > "$OUT/measurements/.step_output" || fail "$*"
  cat "$OUT/measurements/.step_output"
  cat "$OUT/measurements/.step_output" >> "$L"
}

echo "== 1. Regenerate tasks and code from the recorded requests"
node scripts/evaluation/regenerate.mjs "$OUT" || fail "regenerate.mjs (see $OUT/regeneration.json)"

echo "== 2. Measurement (maxCost=32, timeoutMs=15000, $REPS repetitions)"
C="--maxCost 32 --timeoutMs 15000 --repetitions $REPS"
L=$OUT/measurements/run_log.txt
{ echo "started_utc=$(date -u +%FT%TZ)"; echo "node=$(node --version)"; echo "uptime_before: $(uptime)"; } > "$L"
for c in insert_general append popBack prepend setAt; do
  logged node $M --side mold --method $c --tasks "$OUT/regenerated/$c/tasks.json" $C --out "$OUT/measurements/mold_$c.json"
done
for m in insert append popBack setAt; do
  logged node $M --side baseline --method $m --tasks $B --names $m-fixed-env-pair $C --out "$OUT/measurements/baseline_$m.json"
done
logged node $M --side baseline --method prepend --tasks $B --names prepend-fixed-env-pair,prepend-fixed-returnRef $C --out "$OUT/measurements/baseline_prepend.json"
rm -f "$OUT/measurements/.step_output"
{ echo "uptime_after: $(uptime)"; echo "finished_utc=$(date -u +%FT%TZ)"; } >> "$L"
cp $R/2026-10-15-fixed-494d6d4/remeasure/summarize.mjs "$OUT/measurements/"
node "$OUT/measurements/summarize.mjs" > /dev/null || fail "summarize.mjs"
if [ "$REPS" = 10 ]; then
  node scripts/evaluation/compare_measurement.mjs "$OUT/measurements" || fail "measurement does not reproduce the saved ones (see $OUT/measurements/comparison.json)"
else
  node scripts/evaluation/compare_measurement.mjs "$OUT/measurements" --tool-check || fail "tool check of the measurement (see $OUT/measurements/comparison.json)"
fi

echo "== 3. Same problem for MOLD and the baseline"
for c in insert_general append popBack prepend setAt; do
  mkdir -p "$OUT/baseline_spec/$c"
  cp $R/2026-10-14-fresh-recording/$c/raw_request.json "$OUT/baseline_spec/$c/"
done
node $R/2026-10-14-fresh-recording/check_baseline_spec.mjs "$OUT/baseline_spec" || fail "check_baseline_spec.mjs"
same "$OUT/baseline_spec/baseline_spec_check.json" $R/2026-10-14-fresh-recording/baseline_spec_check.json "baseline_spec_check.json"

echo "== 4. rotateRight: re-run of the applied method (demonstrated and other inputs)"
# The records include the known mismatches on inputs that were not demonstrated; equality with
# them means those results were reproduced, not that the method is a right rotation.
for v in rotate-right-494d6d4 rotate-right-4demos-494d6d4; do
  mkdir -p "$OUT/$v/rotateRight"
  cp $R/2026-10-15-$v/rotateRight/source_after.js "$OUT/$v/rotateRight/"
  node $R/2026-10-15-$v/check_rotate.mjs "$OUT/$v/rotateRight" > /dev/null || fail "$v check_rotate.mjs"
  same "$OUT/$v/rotateRight/node_rerun_result.json" $R/2026-10-15-$v/rotateRight/node_rerun_result.json "$v: node_rerun_result.json"
done
node $R/2026-10-15-rotate-right-4demos-494d6d4/diagnose_terms.mjs "$OUT/regenerated/rotateRight_4demos/tasks.json" "$OUT/rotate-right-4demos-494d6d4/diagnose_terms.json" > /dev/null || fail "diagnose_terms.mjs"
same "$OUT/rotate-right-4demos-494d6d4/diagnose_terms.json" $R/2026-10-15-rotate-right-4demos-494d6d4/diagnose_terms.json "diagnose_terms.json"

if [ "$REPS" = 10 ]; then
  echo "Reproduction checks passed. Results: $OUT"
else
  echo "Tool check passed with REPS=$REPS; this is not a reproduction of the 10-repetition measurement. Results: $OUT"
fi
