// MOLD Demo (DLNode insertAfterAt): insert new DLNode(v) after 0-based index i (0 <= i <= len - 2).
// For each call (set test): create newNode(v), link val/prev/next, edit p.next -> newNode and q.prev -> newNode.
class DLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    insertAfterAt(i, v) {
    }
}

let s1_n1 = new DLNode(39);
let s1_n2 = new DLNode(27);
let s1_n3 = new DLNode(53);
s1_n1.next = s1_n2;
s1_n2.prev = s1_n1;
s1_n2.next = s1_n3;
s1_n3.prev = s1_n2;
s1_n1.insertAfterAt(0, 89);

let s2_n1 = new DLNode(39);
let s2_n2 = new DLNode(89);
let s2_n3 = new DLNode(27);
let s2_n4 = new DLNode(53);
s2_n1.next = s2_n2;
s2_n2.prev = s2_n1;
s2_n2.next = s2_n3;
s2_n3.prev = s2_n2;
s2_n3.next = s2_n4;
s2_n4.prev = s2_n3;
s2_n1.insertAfterAt(2, 46);

let s3_n1 = new DLNode(39);
let s3_n2 = new DLNode(89);
let s3_n3 = new DLNode(27);
let s3_n4 = new DLNode(46);
let s3_n5 = new DLNode(53);
s3_n1.next = s3_n2;
s3_n2.prev = s3_n1;
s3_n2.next = s3_n3;
s3_n3.prev = s3_n2;
s3_n3.next = s3_n4;
s3_n4.prev = s3_n3;
s3_n4.next = s3_n5;
s3_n5.prev = s3_n4;
s3_n1.insertAfterAt(1, 71);
