import { ComponentImpl, recursiveImpl } from "../../../../external/escher-ts/dist/components/component.js";
import { AscendRecSynthesizer } from "../../../../external/escher-ts/dist/synthesis/ascendrec/synthesizer.js";
import { componentTerm, ifTerm, varTerm } from "../../../../external/escher-ts/dist/types/term.js";
import { equalTermValue, greaterThan, valueError } from "../../../../external/escher-ts/dist/types/value.js";

// Recursion measure: the number of objects reachable from one reference input (the receiver or an
// explicit reference argument) along the chosen pointer fields. A recursive call must strictly lower
// it with every heap argument unchanged, so the order does not depend on reference ids. null reaches
// nothing.
const reachableCountCompare = (receiverIndex, classHeapIndex, invariantArgIndices, fields) => {
  const count = (ref, heap) => {
    if (ref?.tag !== "ref" || heap?.tag !== "list") {
      return null;
    }
    const seen = new Set();
    const stack = [ref.value];
    while (stack.length > 0) {
      const id = stack.pop();
      if (id === -1 || seen.has(id)) {
        continue;
      }
      const object = heap.elems[id];
      if (id < 0 || object?.tag !== "object") {
        return null;
      }
      seen.add(id);
      for (const field of fields) {
        const next = object.fields[field];
        if (next?.tag === "ref") {
          stack.push(next.value);
        }
      }
    }
    return seen.size;
  };
  return (callee, caller) => {
    if (!invariantArgIndices.every((index) => equalTermValue(callee[index], caller[index]))) {
      return false;
    }
    const after = count(callee[receiverIndex], callee[classHeapIndex]);
    const before = count(caller[receiverIndex], caller[classHeapIndex]);
    return after !== null && before !== null && after < before;
  };
};

// Recursion measure for calls that keep or freely move the receiver: no integer or boolean explicit
// argument grows (integers by absolute value, false below true) and at least one shrinks, with every
// heap argument unchanged. Reference arguments are not compared, so ids play no part.
const scalarArgsCompare = (scalarArgIndices, invariantArgIndices) => (callee, caller) => {
  if (!invariantArgIndices.every((index) => equalTermValue(callee[index], caller[index]))) {
    return false;
  }
  let shrinks = false;
  for (const index of scalarArgIndices) {
    if (greaterThan(callee[index], caller[index])) {
      return false;
    }
    shrinks ||= greaterThan(caller[index], callee[index]);
  }
  return shrinks;
};

// Arguments held fixed by the measure equal the caller's on every example, so a recursive call may
// name them by the parameter itself; escher-ts may have picked another variable with equal values.
const renameInvariantRecursiveArgs = (term, name, inputNames, invariantArgIndices) => {
  switch (term.kind) {
    case "component": {
      const args = term.args.map((arg) => renameInvariantRecursiveArgs(arg, name, inputNames, invariantArgIndices));
      return componentTerm(
        term.name,
        term.name === name ? args.map((arg, index) => (invariantArgIndices.includes(index) ? varTerm(inputNames[index]) : arg)) : args,
      );
    }
    case "if":
      return ifTerm(
        ...[term.condition, term.thenBranch, term.elseBranch].map((sub) =>
          renameInvariantRecursiveArgs(sub, name, inputNames, invariantArgIndices),
        ),
      );
    default:
      return term;
  }
};

const nonEmptySubsets = (items) => {
  const subsets = [];
  for (let mask = 1; mask < 1 << items.length; mask += 1) {
    subsets.push(items.filter((_, index) => mask & (1 << index)));
  }
  return subsets;
};

const SCALAR_ARGS = "scalar-args";

// Tries each recursion measure — every non-empty set of pointer fields from the receiver, then from
// each explicit reference argument, then the integer and boolean explicit arguments — and keeps the cheapest result (then the lowest level, then the first measure).
// Each measure gets the full time budget.
const synthesizeWithMeasures = (rawTask, job, options) => {
  const meta = rawTask.refsynMeta ?? {};
  const receiverIndex = job.inputNames.indexOf(meta.thisRefName);
  const classHeapIndex = job.inputNames.indexOf(meta.classHeapName);
  const invariant = job.recursiveInvariantArgIndices;
  const scalarArgIndices = (meta.explicitArgs ?? [])
    .filter((arg) => arg.taskType === "Int" || arg.taskType === "Bool")
    .map((arg) => job.inputNames.indexOf(arg.name))
    .filter((index) => index >= 0);
  const measures = [];
  if (receiverIndex >= 0 && classHeapIndex >= 0) {
    for (const fields of nonEmptySubsets(meta.pointerFields ?? [])) {
      measures.push({ measure: fields, compare: reachableCountCompare(receiverIndex, classHeapIndex, invariant, fields) });
    }
  }
  // The same measure on each explicit reference argument (e.g. walking `other` up to its root).
  if (classHeapIndex >= 0) {
    (meta.explicitArgs ?? []).forEach((arg, explicitIndex) => {
      const argIndex = job.inputNames.indexOf(arg.name);
      if (!arg.taskType.startsWith("Ref[") || argIndex < 0 || invariant.includes(argIndex)) {
        return;
      }
      for (const fields of nonEmptySubsets(meta.pointerFields ?? [])) {
        measures.push({ measure: { explicitIndex, fields }, compare: reachableCountCompare(argIndex, classHeapIndex, invariant, fields) });
      }
    });
  }
  if (scalarArgIndices.length > 0) {
    measures.push({ measure: SCALAR_ARGS, compare: scalarArgsCompare(scalarArgIndices, invariant) });
  }
  if (measures.length === 0) {
    // Nothing can shrink, so no recursive call is admitted.
    measures.push({ measure: null, compare: () => false });
  }
  const signature = { name: job.functionName, argNames: job.inputNames, inputTypes: job.inputTypes, returnType: job.returnType };
  let best = null;
  for (const { measure, compare } of measures) {
    let result;
    try {
      result = new AscendRecSynthesizer({
        ...options,
        useReductionRules: true,
        onlyForwardSearch: false,
        argListCompare: compare,
        recursiveInvariantArgIndices: invariant,
      }).synthesize(job.functionName, job.inputTypes, job.inputNames, job.returnType, job.env, job.examples);
    } catch (error) {
      // A measure can admit recursions as deep as an argument's value (lowering an integer by one),
      // whose evaluation overflows the stack; that measure gives no result, the others still count.
      if (error instanceof RangeError) {
        continue;
      }
      throw error;
    }
    if (result === null) {
      continue;
    }
    const body = renameInvariantRecursiveArgs(result.program.body, job.functionName, job.inputNames, invariant);
    const impl = recursiveImpl(signature, job.env, compare, body, { enforceDecreasingMeasure: true, invariantArgIndices: invariant });
    if (!job.examples.every(([args, expected]) => equalTermValue(impl.executeEfficient(args), expected))) {
      continue;
    }
    const { cost, depth } = result.program;
    if (best === null || cost < best.cost || (cost === best.cost && depth < best.depth)) {
      best = { body, cost, depth, measure };
    }
  }
  return best;
};

// escher-ts' `equal` is polymorphic, so it also compares whole heaps (the arrays of objects or of a
// field's values), which have no counterpart in JS. Comparing heaps gives the error value, so no
// term uses it; integers, booleans and references are compared as before.
const withoutHeapEquality = (job) => {
  const equal = job.env.get("equal");
  if (equal === undefined) {
    return job;
  }
  const restricted = new ComponentImpl(
    equal.name,
    equal.inputTypes,
    equal.returnType,
    (args) => (args.some((arg) => arg?.tag === "list") ? valueError : equal.impl(args)),
    equal.callByValue,
    equal.isReducible,
  );
  return { ...job, env: new Map([...job.env].map(([name, impl]) => [name, name === "equal" ? restricted : impl])) };
};

export { synthesizeWithMeasures, withoutHeapEquality, reachableCountCompare, scalarArgsCompare };
