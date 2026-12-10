// Regression tests for the IDs in synthesis requests (Testize.synthesize). testize.js is loaded
// unmodified into a vm with the few globals synthesize uses; the request it builds is captured
// instead of being sent.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esprima = require('esprima');

const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));

const SOURCE = `class Node {
    constructor() {
        this.next = null;
    }

    insertBeforeLast(x) {
    }
}
`;

// The heap Kanon's traversal reports at the next checkpoint; tests set it before calling
// checkPrecondGraph, which Kanon runs right before a call that has a demonstration.
let heapAtCheckpoint = null;

function loadTestize() {
    const editor = { getValue: () => SOURCE };
    class DataSet {
        constructor(items) { this._data = Object.fromEntries(items.map((item, i) => [item.id || `e${i}`, clone(item)])); }
        get() { return clone(Object.values(this._data)); }
    }
    const context = vm.createContext({
        __$__: { editor, Traverse: { traverse: () => ({ generateVisjsGraph: () => clone(heapAtCheckpoint) }) } },
        jQuery: { extend: (deep, target, ...sources) => Object.assign(target, ...sources.map(clone)) },
        vis: { DataSet },
        esprima,
        console: { log() {}, warn() {}, error: console.error },
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../testize.js'), 'utf8'), context, { filename: 'testize.js' });
    return context.__$__.Testize;
}

// One run of the program: Kanon resets its per-run state, then records the heap before each
// reached call that has a demonstration.
function run(T, reached) {
    T.initialize();
    for (const [label, heap] of reached) {
        heapAtCheckpoint = heap;
        T.checkPrecondGraph([], {}, label, 'main');
    }
}

// Graph helpers in the shape Kanon's traversal produces (literal nodes are white, ids "<object>-<field>").
const obj = (id, label = 'Node') => ({ id, label, color: { background: 'skyblue' } });
const lit = (id, label) => ({ id, label: String(label), color: { background: 'white' }, isLiteral: true, type: 'number' });
const edge = (from, label, to) => ({ from, label, to });
const variable = (name, to) => [{ id: `__Variable-${name}`, label: name }, edge(`__Variable-${name}`, name, to)];

// A singly linked list given as [[id, value], ...] from variable `name`.
function list(name, items) {
    const nodes = []; const edges = [];
    items.forEach(([id, value], i) => {
        nodes.push(obj(id), lit(`${id}-val`, value));
        edges.push(edge(id, 'val', `${id}-val`));
        if (i + 1 < items.length) edges.push(edge(id, 'next', items[i + 1][0]));
    });
    const [vNode, vEdge] = variable(name, items[0][0]);
    return { nodes: [...nodes, vNode], edges: [...edges, vEdge] };
}
const merge = (...graphs) => ({ nodes: graphs.flatMap((g) => g.nodes), edges: graphs.flatMap((g) => g.edges) });
const dataSet = (items) => ({ _data: Object.fromEntries(items.map((item, i) => [item.id || `e${i}`, clone(item)])), get: () => clone(items) });
const visData = (graph) => ({ nodes: dataSet(graph.nodes), edges: dataSet(graph.edges) });

// Inserts node `created` (value) between `before` and `after` in a graph.
function insertBetween(graph, before, after, created, value, createdLiteral = `${created}-val`) {
    return {
        nodes: [...graph.nodes, obj(created), lit(createdLiteral, value)],
        edges: [...graph.edges.filter((e) => !(e.from === before && e.label === 'next')),
            edge(before, 'next', created), edge(created, 'next', after), edge(created, 'val', createdLiteral)],
    };
}
const insertOperations = (temp, literal, value, before, after) => [
    { editType: 'addNode', id: temp, label: 'Node', isLiteral: false },
    { editType: 'addNode', id: literal, label: String(value), isLiteral: true, type: 'number' },
    { editType: 'addEdge', from: temp, to: literal, label: 'val' },
    { editType: 'addEdge', from: temp, to: after, label: 'next' },
    { editType: 'editEdgeReference', from: before, oldTo: after, newTo: temp, label: 'next' },
];

// The pre-call heap of a validation capture: every object reachable from the receiver and roots.
function captureObjects(graph) {
    const values = Object.fromEntries(graph.nodes.filter((n) => n.isLiteral).map((n) => [n.id, Number(n.label)]));
    return graph.nodes.filter((n) => !n.isLiteral && !n.id.startsWith('__Variable-')).map((n) => {
        const fields = { next: null };
        for (const e of graph.edges.filter((x) => x.from === n.id)) {
            fields[e.label] = e.label === 'val' ? values[e.to] : { ref: e.to };
        }
        return { id: n.id, className: n.label, fields };
    });
}

function prepare(T) {
    T.parseEditorAst = () => esprima.parseScript(SOURCE, { loc: true, range: true, tolerant: true });
    T.captureInstance = (name, source) => ({ name, source, instance: { fields: { next: null } } });
    const sent = {};
    T.dispatchSynthesisRequest = (p) => { sent.payload = clone(p); return Promise.resolve(null); };
    return sent;
}

// Stores one demonstration per call, as Kanon keeps them after accept, with the heap the last run
// that reached the call left after it (actualGraph). The heap before the call is recorded
// separately, by running checkPrecondGraph.
function storeDemonstration(T, call, { reached = true } = {}) {
    const capture = { source: SOURCE, classes: [{ name: 'Node', source: SOURCE }],
        example: { callLabel: call.label, contextSensitiveID: 'main', objects: captureObjects(call.pre), values: {}, arguments: [call.arg] } };
    T.callParenthesisPos[call.label] = { methodName: 'insertBeforeLast' };
    T.storedTest[call.label] = { main: { methodName: 'insertBeforeLast', operations: clone(call.operations),
        testData: visData(call.expected), precond: clone(call.precond || call.pre), validation: clone(capture) } };
    if (reached) T.storedCallArguments[call.label] = { main: { receiverObject: call.receiver, arguments: [call.arg], argumentTypes: ['Int'], validation: clone(capture) } };
    T.storedActualGraph[call.label] = { main: clone(call.post) };
}

// One stored demonstration per call, as Kanon keeps them after accept and the latest run.
function buildRequest(calls) {
    const T = loadTestize();
    const sent = prepare(T);
    T.initialize();
    for (const call of calls) storeDemonstration(T, call);
    // The latest run reaches every call; Kanon records each pre-call heap itself.
    for (const call of calls) {
        heapAtCheckpoint = call.pre;
        T.checkPrecondGraph([], {}, call.label, 'main');
    }
    T.synthesize();
    return sent.payload;
}

const endpoints = (operations) => operations.map((o) => [o.editType, o.id ?? o.from, o.to ?? o.oldTo ?? null, o.newTo ?? null, o.label]);
const heap = (validationCase) => Object.fromEntries(validationCase.objects.map((o) => [o.id, o.fields]));
const ids = (validationCase) => validationCase.objects.map((o) => o.id);

// Existing objects built inside a helper (call-scoped ids) or at top level.
const CALL_IDS = { A: 'main-call1-FunctionDeclaration1-new1', B: 'main-call2-FunctionDeclaration1-new1',
    C: 'main-call4-FunctionDeclaration1-new1', D: 'main-call5-FunctionDeclaration1-new1' };
const NEW_IDS = { A: 'main-new1', B: 'main-new2', C: 'main-new3', D: 'main-new4' };
// Objects the method creates once code is applied (Kanon names them by the call inside the method).
const R1 = 'main-call3-FunctionExpression4-new4';
const R2 = 'main-call8-FunctionExpression4-new4';

// Demonstration 1: r1 = A(5) -> B(-13), insert 800 before B. Demonstration 2: r2 = C(-40) -> D(60), insert 801 before D.
function twoDemonstrations(I, { applied }) {
    const r1 = list('r1', [[I.A, 5], [I.B, -13]]);
    const r2 = list('r2', [[I.C, -40], [I.D, 60]]);
    const first = {
        label: 'call3', receiver: I.A, arg: 800, pre: r1,
        post: applied ? insertBetween(r1, I.A, I.B, R1, 800) : r1,
        expected: insertBetween(r1, I.A, I.B, '__temp1', 800, '__temp2'),
        operations: insertOperations('__temp1', '__temp2', 800, I.A, I.B),
    };
    // Before demonstration 2 runs, r1 already holds the node demonstration 1 created: the stored
    // test's object (named __temp1) without code, the method's own object (R1) with code applied.
    const r1After = insertBetween(r1, I.A, I.B, applied ? R1 : '__temp1', 800);
    const pre2 = merge(r2, r1After);
    const second = {
        label: 'call8', receiver: I.C, arg: 801, pre: pre2,
        post: applied ? merge(insertBetween(r2, I.C, I.D, R2, 801), r1After) : pre2,
        expected: merge(insertBetween(r2, I.C, I.D, '__temp3', 801, '__temp4'), r1After),
        operations: insertOperations('__temp3', '__temp4', 801, I.C, I.D),
    };
    return [first, second];
}

describe('synthesis request IDs when a demonstration inserts into existing structure', () => {
    test('1. existing helper-built objects keep their ids and references (empty method)', () => {
        const payload = buildRequest(twoDemonstrations(CALL_IDS, { applied: false }));
        const [m1, m2] = payload.method_calls;
        expect(m1.idMapping).toEqual({});
        expect(endpoints(m1.operations)).toEqual([
            ['addNode', '__temp1', null, null, 'Node'],
            ['addNode', '__temp2', null, null, '800'],
            ['addEdge', '__temp1', '__temp2', null, 'val'],
            ['addEdge', '__temp1', CALL_IDS.B, null, 'next'],
            ['editEdgeReference', CALL_IDS.A, CALL_IDS.B, '__temp1', 'next'],
        ]);
        expect(endpoints(m2.operations).slice(3)).toEqual([
            ['addEdge', '__temp3', CALL_IDS.D, null, 'next'],
            ['editEdgeReference', CALL_IDS.C, CALL_IDS.D, '__temp3', 'next'],
        ]);
        const [h1, h2] = payload.validation.cases.map(heap);
        expect(h1).toEqual({ [CALL_IDS.A]: { next: { ref: CALL_IDS.B }, val: 5 }, [CALL_IDS.B]: { next: null, val: -13 } });
        // 5. demonstration 2's pre-call heap holds demonstration 1's created object once, beside the unchanged B.
        expect(ids(payload.validation.cases[1]).sort()).toEqual([CALL_IDS.A, CALL_IDS.B, CALL_IDS.C, CALL_IDS.D, '__temp1'].sort());
        expect(h2[CALL_IDS.A]).toEqual({ next: { ref: '__temp1' }, val: 5 });
        expect(h2.__temp1).toEqual({ next: { ref: CALL_IDS.B }, val: 800 });
        expect(h2[CALL_IDS.B]).toEqual({ next: null, val: -13 });
    });

    test('2. call-scoped and top-level ids give the same request up to renaming', () => {
        for (const applied of [false, true]) {
            // Rename the existing objects' ids textually (literal ids are "<id>-val" and are renamed with them).
            const withCall = Object.keys(CALL_IDS).reduce((text, k) => text.split(CALL_IDS[k]).join(NEW_IDS[k]),
                JSON.stringify(buildRequest(twoDemonstrations(CALL_IDS, { applied }))));
            const withNew = JSON.stringify(buildRequest(twoDemonstrations(NEW_IDS, { applied })));
            const strip = (s) => { const p = JSON.parse(s); p.method_calls.forEach((m) => { delete m.actualGraph; delete m.precondGraph; }); delete p.vis_graph; return p; };
            expect(strip(withCall)).toEqual(strip(withNew));
        }
    });

    test('3 and 4. after the code is applied, existing objects stay and created objects map to their __temp ids', () => {
        const payload = buildRequest(twoDemonstrations(CALL_IDS, { applied: true }));
        const [m1, m2] = payload.method_calls;
        // 4. the object the method created is tied to the demonstration's new node and its literal.
        expect(m1.idMapping).toEqual({ __temp1: R1, __temp2: `${R1}-val` });
        expect(m2.idMapping).toEqual({ __temp3: R2, __temp4: `${R2}-val` });
        // 3. the existing tail B is not tied to the new node, so the edits keep their endpoints.
        expect(endpoints(m1.operations).slice(3)).toEqual([
            ['addEdge', '__temp1', CALL_IDS.B, null, 'next'],
            ['editEdgeReference', CALL_IDS.A, CALL_IDS.B, '__temp1', 'next'],
        ]);
        expect(endpoints(m2.operations).slice(3)).toEqual([
            ['addEdge', '__temp3', CALL_IDS.D, null, 'next'],
            ['editEdgeReference', CALL_IDS.C, CALL_IDS.D, '__temp3', 'next'],
        ]);
        const [h1, h2] = payload.validation.cases.map(heap);
        expect(h1).toEqual({ [CALL_IDS.A]: { next: { ref: CALL_IDS.B }, val: 5 }, [CALL_IDS.B]: { next: null, val: -13 } });
        // 5. demonstration 1's created object (R1 at run time) appears once, under demonstration 1's id.
        expect(ids(payload.validation.cases[1]).sort()).toEqual([CALL_IDS.A, CALL_IDS.B, CALL_IDS.C, CALL_IDS.D, '__temp1'].sort());
        expect(h2.__temp1).toEqual({ next: { ref: CALL_IDS.B }, val: 800 });
        expect(h2[CALL_IDS.B]).toEqual({ next: null, val: -13 });
    });

    test('3. a stale precondition graph does not tie an existing object to a created one', () => {
        // The stored precondition was recorded in an earlier run, where r1's tail had another id.
        const [first] = twoDemonstrations(CALL_IDS, { applied: true });
        const stale = 'main-call2-FunctionDeclaration1-new9';
        first.precond = JSON.parse(JSON.stringify(first.pre).split(CALL_IDS.B).join(stale));
        first.operations = insertOperations('__temp1', '__temp2', 800, CALL_IDS.A, stale);
        const payload = buildRequest([first]);
        expect(payload.method_calls[0].idMapping).toEqual({ __temp1: R1, __temp2: `${R1}-val` });
        // The recorded id of the tail resolves to the tail of the latest pre-call heap, not to R1.
        expect(endpoints(payload.method_calls[0].operations).slice(3)).toEqual([
            ['addEdge', '__temp1', CALL_IDS.B, null, 'next'],
            ['editEdgeReference', CALL_IDS.A, CALL_IDS.B, '__temp1', 'next'],
        ]);
    });
});

describe('cases that already worked keep working', () => {
    test('6. appending after the tail (empty method and applied code)', () => {
        for (const I of [CALL_IDS, NEW_IDS]) {
            const r1 = list('r1', [[I.A, 5], [I.B, -13]]);
            const appended = (id, lit_) => ({ nodes: [...r1.nodes, obj(id), lit(lit_, 800)], edges: [...r1.edges, edge(I.B, 'next', id), edge(id, 'val', lit_)] });
            const operations = [
                { editType: 'addNode', id: '__temp1', label: 'Node', isLiteral: false },
                { editType: 'addNode', id: '__temp2', label: '800', isLiteral: true, type: 'number' },
                { editType: 'addEdge', from: '__temp1', to: '__temp2', label: 'val' },
                { editType: 'addEdge', from: I.B, to: '__temp1', label: 'next' },
            ];
            const base = { label: 'call3', receiver: I.A, arg: 800, pre: r1, expected: appended('__temp1', '__temp2'), operations };
            const empty = buildRequest([{ ...base, post: r1 }]);
            expect(empty.method_calls[0].idMapping).toEqual({});
            expect(endpoints(empty.method_calls[0].operations)).toEqual(endpoints(operations));
            const applied = buildRequest([{ ...base, post: appended(R1, `${R1}-val`) }]);
            expect(applied.method_calls[0].idMapping).toEqual({ __temp1: R1, __temp2: `${R1}-val` });
            expect(endpoints(applied.method_calls[0].operations)).toEqual(endpoints(operations));
        }
    });

    test('6. the recorded insertAfter of 2026-11-05 (doubly linked, top-level ids) keeps its operations', () => {
        const recorded = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/insertAfter-2026-11-05-call1.json'), 'utf8'));
        const T = loadTestize();
        let payload;
        T.dispatchSynthesisRequest = (p) => { payload = clone(p); return Promise.resolve(null); };
        T.callParenthesisPos.call1 = { methodName: 'insertAfter' };
        T.storedTest.call1 = { main: { methodName: 'insertAfter', operations: clone(recorded.operations), testData: visData(recorded.expected), precond: clone(recorded.precondGraph) } };
        T.storedCallArguments.call1 = { main: { receiverObject: recorded.receiverObject, arguments: recorded.arguments } };
        T.storedActualGraph.call1 = { main: clone(recorded.actualGraph) };
        // The run that produced actualGraph started from the recorded precondition.
        heapAtCheckpoint = recorded.precondGraph;
        T.checkPrecondGraph([], {}, 'call1', 'main');
        T.synthesize();
        expect(payload.method_calls[0].operations).toEqual(recorded.operations);
        expect(payload.method_calls[0].idMapping).toEqual({});
    });
});

describe('the pre-call heap Kanon records for each run', () => {
    // The same lists after a re-run that numbers the calls differently.
    const RERUN_IDS = { A: 'main-call21-FunctionDeclaration1-new1', B: 'main-call22-FunctionDeclaration1-new1',
        C: 'main-call24-FunctionDeclaration1-new1', D: 'main-call25-FunctionDeclaration1-new1' };
    const nodeIds = (graph) => graph.nodes.map((n) => n.id);
    const reachInLatestRun = (T, call) => {
        T.callParenthesisPos[call.label] = { methodName: 'insertBeforeLast' };
        T.storedCallArguments[call.label] = { main: { receiverObject: call.receiver, arguments: [call.arg], argumentTypes: ['Int'] } };
        T.storedActualGraph[call.label] = { main: clone(call.post) };
        heapAtCheckpoint = call.pre;
        T.checkPrecondGraph([], {}, call.label, 'main');
    };

    test('7. a re-run with the same shape and new ids refreshes the pre-call heap, and the request uses it', () => {
        const T = loadTestize();
        const sent = prepare(T);
        // Recording run: ids CALL_IDS, empty method.
        const [recorded] = twoDemonstrations(CALL_IDS, { applied: false });
        T.initialize();
        storeDemonstration(T, recorded);
        heapAtCheckpoint = recorded.pre;
        T.checkPrecondGraph([], {}, 'call3', 'main');
        expect(nodeIds(T.storedPreCallGraph.call3.main)).toContain(CALL_IDS.B);
        // Latest run: same shape, new ids, code applied (the method creates R1).
        const [latest] = twoDemonstrations(RERUN_IDS, { applied: true });
        T.initialize();
        reachInLatestRun(T, latest);
        // The stored precondition still has the recording run's ids; the pre-call heap is the latest.
        expect(nodeIds(T.storedTest.call3.main.precond)).toContain(CALL_IDS.B);
        expect(nodeIds(T.storedTest.call3.main.precond)).not.toContain(RERUN_IDS.B);
        expect(nodeIds(T.storedPreCallGraph.call3.main)).toContain(RERUN_IDS.B);
        expect(nodeIds(T.storedPreCallGraph.call3.main)).not.toContain(CALL_IDS.B);
        T.synthesize();
        const [m] = sent.payload.method_calls;
        expect(m.idMapping).toEqual({ __temp1: R1, __temp2: `${R1}-val` });
        // The recorded edits are expressed in the latest run's ids, and the tail stays the tail.
        expect(m.receiverObject).toBe(RERUN_IDS.A);
        expect(endpoints(m.operations).slice(3)).toEqual([
            ['addEdge', '__temp1', RERUN_IDS.B, null, 'next'],
            ['editEdgeReference', RERUN_IDS.A, RERUN_IDS.B, '__temp1', 'next'],
        ]);
    });

    test('7. a call not reached in the latest run has no pre-call heap, and no stale state rewrites its ids', () => {
        const T = loadTestize();
        const sent = prepare(T);
        // An earlier run left call3's heaps (latest ids RERUN_IDS); its stored precondition has older ids.
        const [first, second] = twoDemonstrations(RERUN_IDS, { applied: false });
        first.precond = twoDemonstrations(CALL_IDS, { applied: false })[0].pre;
        T.initialize();
        storeDemonstration(T, first);
        storeDemonstration(T, second);
        heapAtCheckpoint = first.pre;
        T.checkPrecondGraph([], {}, 'call3', 'main');
        // The latest run reaches only call8.
        T.initialize();
        reachInLatestRun(T, second);
        T.callParenthesisPos.call3 = { methodName: 'insertBeforeLast' };
        expect(T.storedPreCallGraph.call3).toBeUndefined();
        T.synthesize();
        const [m1, m2] = sent.payload.method_calls;
        // Nothing shows which objects existed before call3, so nothing is tied and nothing is rewritten.
        expect(m1.idMapping).toEqual({});
        expect(m1.operations).toEqual(first.operations);
        expect(endpoints(m2.operations).slice(3)).toEqual([
            ['addEdge', '__temp3', RERUN_IDS.D, null, 'next'],
            ['editEdgeReference', RERUN_IDS.C, RERUN_IDS.D, '__temp3', 'next'],
        ]);
        // The demonstration that was not reached has no validation state, so the request says so.
        expect(sent.payload.validation.error).toBeDefined();
    });

    test('7. without any pre-call heap, an old stored precondition is not used in its place', () => {
        const T = loadTestize();
        const sent = prepare(T);
        // call3 has heaps left after it in the latest ids, but no pre-call heap was ever recorded;
        // its stored precondition has older ids, so it would not exclude the latest tail.
        const [first] = twoDemonstrations(RERUN_IDS, { applied: false });
        first.precond = twoDemonstrations(CALL_IDS, { applied: false })[0].pre;
        T.initialize();
        storeDemonstration(T, first);
        expect(T.storedPreCallGraph.call3).toBeUndefined();
        T.synthesize();
        const [m] = sent.payload.method_calls;
        expect(m.idMapping).toEqual({});
        expect(m.operations).toEqual(first.operations);
    });
});
