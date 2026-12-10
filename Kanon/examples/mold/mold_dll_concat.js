// MOLD Demo (DLNode concat): concatenate disjoint DLNode list other onto tail of this (len >= 1).
// For each call (set test): Add Edge "next" (tail -> other) and Add Edge "prev" (other -> tail).
class DLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    concat(other) {
    }
}

let s1_d0 = new DLNode(107);
let s1_d1 = new DLNode(253);
let s1_e0 = new DLNode(419);
let s1_e1 = new DLNode(611);
s1_d0.next = s1_d1;
s1_d1.prev = s1_d0;
s1_e0.next = s1_e1;
s1_e1.prev = s1_e0;
s1_d0.concat(s1_e0);

let s2_d0 = new DLNode(191);
let s2_e0 = new DLNode(307);
let s2_e1 = new DLNode(503);
s2_e0.next = s2_e1;
s2_e1.prev = s2_e0;
s2_d0.concat(s2_e0);

let s3_d0 = new DLNode(113);
let s3_d1 = new DLNode(227);
let s3_d2 = new DLNode(353);
let s3_e0 = new DLNode(467);
s3_d0.next = s3_d1;
s3_d1.prev = s3_d0;
s3_d1.next = s3_d2;
s3_d2.prev = s3_d1;
s3_d0.concat(s3_e0);

let s4_d0 = new DLNode(131);
let s4_d1 = new DLNode(277);
let s4_d2 = new DLNode(389);
let s4_d3 = new DLNode(509);
let s4_e0 = new DLNode(641);
let s4_e1 = new DLNode(797);
s4_d0.next = s4_d1;
s4_d1.prev = s4_d0;
s4_d1.next = s4_d2;
s4_d2.prev = s4_d1;
s4_d2.next = s4_d3;
s4_d3.prev = s4_d2;
s4_e0.next = s4_e1;
s4_e1.prev = s4_e0;
s4_d0.concat(s4_e0);
