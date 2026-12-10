// MOLD Demo (DLNode popFront): detach head (len >= 2) and return new head.
// For each call (set test): Delete Edge "next" (this -> nextHead), Delete Edge "prev" (nextHead -> this), return nextHead.
class DLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    popFront() {
    }
}

let s1_n1 = new DLNode(39);
let s1_n2 = new DLNode(27);
let s1_n3 = new DLNode(53);
let s1_n4 = new DLNode(89);
s1_n1.next = s1_n2;
s1_n2.prev = s1_n1;
s1_n2.next = s1_n3;
s1_n3.prev = s1_n2;
s1_n3.next = s1_n4;
s1_n4.prev = s1_n3;
s1_n1.popFront();

let s2_n2 = new DLNode(27);
let s2_n3 = new DLNode(53);
let s2_n4 = new DLNode(89);
let s2_n1 = new DLNode(39);
s2_n2.next = s2_n3;
s2_n3.prev = s2_n2;
s2_n3.next = s2_n4;
s2_n4.prev = s2_n3;
s2_n2.popFront();

let s3_n3 = new DLNode(53);
let s3_n4 = new DLNode(89);
let s3_n1 = new DLNode(39);
let s3_n2 = new DLNode(27);
s3_n3.next = s3_n4;
s3_n4.prev = s3_n3;
s3_n3.popFront();
