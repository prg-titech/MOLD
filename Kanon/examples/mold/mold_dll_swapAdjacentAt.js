// MOLD Demo (DLNode swapAdjacentAt): swap adjacent nodes at i and i + 1 (1 <= i <= len - 3).
// For each call (set test): rewire all 6 bidirectional edges around node[i-1], node[i], node[i+1], node[i+2].
class DLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    swapAdjacentAt(i) {
    }
}

let s1_d0 = new DLNode(107);
let s1_d1 = new DLNode(253);
let s1_d2 = new DLNode(419);
let s1_d3 = new DLNode(611);
let s1_d4 = new DLNode(733);
s1_d0.next = s1_d1;
s1_d1.prev = s1_d0;
s1_d1.next = s1_d2;
s1_d2.prev = s1_d1;
s1_d2.next = s1_d3;
s1_d3.prev = s1_d2;
s1_d3.next = s1_d4;
s1_d4.prev = s1_d3;
s1_d0.swapAdjacentAt(1);

let s2_d0 = new DLNode(191);
let s2_d1 = new DLNode(307);
let s2_d2 = new DLNode(503);
let s2_d3 = new DLNode(709);
let s2_d4 = new DLNode(809);
let s2_d5 = new DLNode(907);
s2_d0.next = s2_d1;
s2_d1.prev = s2_d0;
s2_d1.next = s2_d2;
s2_d2.prev = s2_d1;
s2_d2.next = s2_d3;
s2_d3.prev = s2_d2;
s2_d3.next = s2_d4;
s2_d4.prev = s2_d3;
s2_d4.next = s2_d5;
s2_d5.prev = s2_d4;
s2_d0.swapAdjacentAt(3);

let s3_d0 = new DLNode(113);
let s3_d1 = new DLNode(227);
let s3_d2 = new DLNode(353);
let s3_d3 = new DLNode(467);
let s3_d4 = new DLNode(613);
s3_d0.next = s3_d1;
s3_d1.prev = s3_d0;
s3_d1.next = s3_d2;
s3_d2.prev = s3_d1;
s3_d2.next = s3_d3;
s3_d3.prev = s3_d2;
s3_d3.next = s3_d4;
s3_d4.prev = s3_d3;
s3_d0.swapAdjacentAt(2);

let s4_d0 = new DLNode(131);
let s4_d1 = new DLNode(277);
let s4_d2 = new DLNode(389);
let s4_d3 = new DLNode(509);
let s4_d4 = new DLNode(641);
let s4_d5 = new DLNode(797);
let s4_d6 = new DLNode(887);
s4_d0.next = s4_d1;
s4_d1.prev = s4_d0;
s4_d1.next = s4_d2;
s4_d2.prev = s4_d1;
s4_d2.next = s4_d3;
s4_d3.prev = s4_d2;
s4_d3.next = s4_d4;
s4_d4.prev = s4_d3;
s4_d4.next = s4_d5;
s4_d5.prev = s4_d4;
s4_d5.next = s4_d6;
s4_d6.prev = s4_d5;
s4_d0.swapAdjacentAt(4);
