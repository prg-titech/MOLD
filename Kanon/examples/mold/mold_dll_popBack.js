// MOLD Demo (DLNode popBack): detach the tail node from a list of length >= 2.
// For each call (set test): Delete Edge "next" (penultimate -> tail) and Delete Edge "prev" (tail -> penultimate).
class DLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    popBack() {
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
s1_n1.popBack();

let s2_n1 = new DLNode(39);
let s2_n2 = new DLNode(27);
let s2_n3 = new DLNode(53);
let s2_n4 = new DLNode(89);
s2_n1.next = s2_n2;
s2_n2.prev = s2_n1;
s2_n2.next = s2_n3;
s2_n3.prev = s2_n2;
s2_n1.popBack();

let s3_n1 = new DLNode(39);
let s3_n2 = new DLNode(27);
let s3_n3 = new DLNode(53);
let s3_n4 = new DLNode(89);
s3_n1.next = s3_n2;
s3_n2.prev = s3_n1;
s3_n1.popBack();
