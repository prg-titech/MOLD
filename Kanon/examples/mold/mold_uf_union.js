// MOLD Demo (UFNode union): union-find union without rank, root(this).parent = root(other).
// Precondition: this and other are in different trees.
// For each call (set test): Add Edge "parent" (root of this -> root of other).
class UFNode {
    constructor(val) {
        this.val = val;
        this.parent = null;
    }

    union(other) {
    }
}

let s1_a0 = new UFNode(517);
let s1_a1 = new UFNode(233);
let s1_b0 = new UFNode(709);
let s1_b1 = new UFNode(151);
let s1_b2 = new UFNode(863);
let s1_b3 = new UFNode(349);
s1_a1.parent = s1_a0;
s1_b1.parent = s1_b0;
s1_b2.parent = s1_b1;
s1_b3.parent = s1_b0;
s1_a0.union(s1_b2);

let s2_a0 = new UFNode(421);
let s2_a1 = new UFNode(677);
let s2_a2 = new UFNode(193);
let s2_a3 = new UFNode(811);
let s2_b0 = new UFNode(307);
let s2_b1 = new UFNode(559);
let s2_c0 = new UFNode(947);
s2_a1.parent = s2_a0;
s2_a2.parent = s2_a1;
s2_a3.parent = s2_a0;
s2_b1.parent = s2_b0;
s2_a2.union(s2_b0);

let s3_a0 = new UFNode(613);
let s3_a1 = new UFNode(281);
let s3_a2 = new UFNode(739);
let s3_a3 = new UFNode(167);
let s3_a4 = new UFNode(991);
let s3_b0 = new UFNode(457);
let s3_b1 = new UFNode(823);
let s3_b2 = new UFNode(211);
s3_a1.parent = s3_a0;
s3_a2.parent = s3_a1;
s3_a3.parent = s3_a2;
s3_a4.parent = s3_a1;
s3_b1.parent = s3_b0;
s3_b2.parent = s3_b0;
s3_a3.union(s3_b1);

let s4_a0 = new UFNode(373);
let s4_a1 = new UFNode(641);
let s4_a2 = new UFNode(127);
let s4_b0 = new UFNode(883);
let s4_b1 = new UFNode(269);
let s4_b2 = new UFNode(587);
let s4_b3 = new UFNode(431);
let s4_b4 = new UFNode(719);
let s4_c0 = new UFNode(157);
let s4_c1 = new UFNode(953);
s4_a1.parent = s4_a0;
s4_a2.parent = s4_a0;
s4_b1.parent = s4_b0;
s4_b2.parent = s4_b1;
s4_b3.parent = s4_b2;
s4_b4.parent = s4_b1;
s4_c1.parent = s4_c0;
s4_a1.union(s4_b3);
