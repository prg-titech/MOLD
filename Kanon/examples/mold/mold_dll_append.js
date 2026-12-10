// MOLD Demo (DLNode append): append new DLNode(v) to the tail (len >= 1).
// For each call (set test): Add Node("DLNode"), Add Node(Literal: v),
//   Add Edge "val" (newNode -> v), Add Edge "prev" (newNode -> tail), Add Edge "next" (tail -> newNode).
class DLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    append(v) {
    }
}

let s1_n1 = new DLNode(39);
s1_n1.append(27);

let s2_n1 = new DLNode(39);
let s2_n2 = new DLNode(27);
s2_n1.next = s2_n2;
s2_n2.prev = s2_n1;
s2_n1.append(53);

let s3_n1 = new DLNode(39);
let s3_n2 = new DLNode(27);
let s3_n3 = new DLNode(53);
s3_n1.next = s3_n2;
s3_n2.prev = s3_n1;
s3_n2.next = s3_n3;
s3_n3.prev = s3_n2;
s3_n1.append(89);
