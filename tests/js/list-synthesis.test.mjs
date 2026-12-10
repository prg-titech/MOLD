import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));

function synthesizedNode(request) {
  const output = execFileSync("cargo", ["run", "-q", "--example", "run_payload", "--", request], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const responseLine = /^HTTP 200[^\n]*\n/m.exec(output);
  assert.ok(responseLine, "run_payload must return HTTP 200");
  const response = JSON.parse(output.slice(responseLine.index + responseLine[0].length));
  assert.equal(response.validation.status, "passed");
  return new Function(`return class Node { ${response.code.join("\n")}\n${response.composed_method_code} }`)();
}

function list(Node, values) {
  return values.reduceRight((next, val) => Object.assign(new Node(), { val, next }), null);
}

for (const method of ["insert", "setVal", "prepend", "setAt"]) {
  test(`synthesized ${method} produces the expected list on unseen inputs`, () => {
    const request = method === "insert" ? "tests/data/paper_insert.json" : `tests/data/list_methods/${method}_request.json`;
    const Node = synthesizedNode(request);
    const maxLength = { insert: 4, setVal: 3, prepend: 3, setAt: 6 }[method];
    for (let length = 1; length <= maxLength; length++) {
      const values = Array.from({ length }, (_, i) => (i + 1) * 10);
      if (method === "insert" || method === "setAt") {
        for (let index = 0; index < length; index++) {
          const head = list(Node, values);
          const expected = [...values];
          if (method === "insert") expected.splice(index + 1, 0, 99);
          else expected[index] = 99;
          head[method](index, 99);
          assert.deepEqual(head, list(Node, expected));
        }
      } else {
        for (const value of [0, -1, 10, 1000]) {
          const head = list(Node, values);
          if (method === "prepend") {
            assert.deepEqual(head.prepend(value), list(Node, [value, ...values]));
          } else {
            head.setVal(value);
            assert.deepEqual(head, list(Node, [value, ...values.slice(1)]));
          }
        }
      }
    }
  });
}
