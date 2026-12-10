// MOLD Demo (CircularDLNode insertAfterAt): insert new CircularDLNode(v) after index i (0 <= i <= len - 1).
// For each call (set test): create newNode(v), link val/prev/next, edit p.next -> newNode and q.prev -> newNode.
class CircularDLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    insertAfterAt(i, v) {
    }
}

let s1_cd0 = new CircularDLNode(107);
let s1_cd1 = new CircularDLNode(253);
let s1_cd2 = new CircularDLNode(419);
s1_cd0.prev = s1_cd2;
s1_cd0.next = s1_cd1;
s1_cd1.prev = s1_cd0;
s1_cd1.next = s1_cd2;
s1_cd2.prev = s1_cd1;
s1_cd2.next = s1_cd0;
s1_cd0.insertAfterAt(2, 151);

let s2_cd0 = new CircularDLNode(191);
let s2_cd1 = new CircularDLNode(307);
let s2_cd2 = new CircularDLNode(503);
let s2_cd3 = new CircularDLNode(709);
s2_cd0.prev = s2_cd3;
s2_cd0.next = s2_cd1;
s2_cd1.prev = s2_cd0;
s2_cd1.next = s2_cd2;
s2_cd2.prev = s2_cd1;
s2_cd2.next = s2_cd3;
s2_cd3.prev = s2_cd2;
s2_cd3.next = s2_cd0;
s2_cd0.insertAfterAt(0, 353);

let s3_cd0 = new CircularDLNode(113);
let s3_cd1 = new CircularDLNode(227);
let s3_cd2 = new CircularDLNode(353);
let s3_cd3 = new CircularDLNode(467);
let s3_cd4 = new CircularDLNode(613);
s3_cd0.prev = s3_cd4;
s3_cd0.next = s3_cd1;
s3_cd1.prev = s3_cd0;
s3_cd1.next = s3_cd2;
s3_cd2.prev = s3_cd1;
s3_cd2.next = s3_cd3;
s3_cd3.prev = s3_cd2;
s3_cd3.next = s3_cd4;
s3_cd4.prev = s3_cd3;
s3_cd4.next = s3_cd0;
s3_cd0.insertAfterAt(1, 773);

let s4_cd0 = new CircularDLNode(131);
let s4_cd1 = new CircularDLNode(277);
let s4_cd2 = new CircularDLNode(389);
let s4_cd3 = new CircularDLNode(509);
let s4_cd4 = new CircularDLNode(641);
s4_cd0.prev = s4_cd4;
s4_cd0.next = s4_cd1;
s4_cd1.prev = s4_cd0;
s4_cd1.next = s4_cd2;
s4_cd2.prev = s4_cd1;
s4_cd2.next = s4_cd3;
s4_cd3.prev = s4_cd2;
s4_cd3.next = s4_cd4;
s4_cd4.prev = s4_cd3;
s4_cd4.next = s4_cd0;
s4_cd0.insertAfterAt(3, 911);
