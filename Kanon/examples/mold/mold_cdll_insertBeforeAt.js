// MOLD Demo (CircularDLNode insertBeforeAt): insert new CircularDLNode(v) before index i (0 <= i <= len - 1).
// For each call (set test): create newNode(v), link val/prev/next, edit q.prev.next -> newNode and q.prev -> newNode.
class CircularDLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    insertBeforeAt(i, v) {
    }
}

let s1_cd0 = new CircularDLNode(107);
let s1_cd1 = new CircularDLNode(253);
let s1_cd2 = new CircularDLNode(419);
let s1_cd3 = new CircularDLNode(611);
s1_cd0.prev = s1_cd3;
s1_cd0.next = s1_cd1;
s1_cd1.prev = s1_cd0;
s1_cd1.next = s1_cd2;
s1_cd2.prev = s1_cd1;
s1_cd2.next = s1_cd3;
s1_cd3.prev = s1_cd2;
s1_cd3.next = s1_cd0;
s1_cd0.insertBeforeAt(0, 151);

let s2_cd0 = new CircularDLNode(191);
let s2_cd1 = new CircularDLNode(307);
let s2_cd2 = new CircularDLNode(503);
let s2_cd3 = new CircularDLNode(709);
let s2_cd4 = new CircularDLNode(809);
s2_cd0.prev = s2_cd4;
s2_cd0.next = s2_cd1;
s2_cd1.prev = s2_cd0;
s2_cd1.next = s2_cd2;
s2_cd2.prev = s2_cd1;
s2_cd2.next = s2_cd3;
s2_cd3.prev = s2_cd2;
s2_cd3.next = s2_cd4;
s2_cd4.prev = s2_cd3;
s2_cd4.next = s2_cd0;
s2_cd0.insertBeforeAt(2, 353);

let s3_cd0 = new CircularDLNode(113);
let s3_cd1 = new CircularDLNode(227);
let s3_cd2 = new CircularDLNode(353);
s3_cd0.prev = s3_cd2;
s3_cd0.next = s3_cd1;
s3_cd1.prev = s3_cd0;
s3_cd1.next = s3_cd2;
s3_cd2.prev = s3_cd1;
s3_cd2.next = s3_cd0;
s3_cd0.insertBeforeAt(2, 773);

let s4_cd0 = new CircularDLNode(131);
let s4_cd1 = new CircularDLNode(277);
let s4_cd2 = new CircularDLNode(389);
let s4_cd3 = new CircularDLNode(509);
let s4_cd4 = new CircularDLNode(641);
let s4_cd5 = new CircularDLNode(797);
s4_cd0.prev = s4_cd5;
s4_cd0.next = s4_cd1;
s4_cd1.prev = s4_cd0;
s4_cd1.next = s4_cd2;
s4_cd2.prev = s4_cd1;
s4_cd2.next = s4_cd3;
s4_cd3.prev = s4_cd2;
s4_cd3.next = s4_cd4;
s4_cd4.prev = s4_cd3;
s4_cd4.next = s4_cd5;
s4_cd5.prev = s4_cd4;
s4_cd5.next = s4_cd0;
s4_cd0.insertBeforeAt(4, 911);
