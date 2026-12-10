// MOLD Demo (DLNode prepend): prepend new DLNode(v) before head and return it.
// For each call (set test): Add Node("DLNode"), Add Node(Literal: v),
//   Add Edge "val", Add Edge "next" (newNode -> this), Add Edge "prev" (this -> newNode), return newNode.
class DLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    prepend(v) {
    }
}

let s1_n1 = new DLNode(39);
let s1_n2 = new DLNode(27);
s1_n1.next = s1_n2;
s1_n2.prev = s1_n1;
s1_n1.prepend(53);

let s2_n1 = new DLNode(53);
let s2_n2 = new DLNode(39);
let s2_n3 = new DLNode(27);
s2_n1.next = s2_n2;
s2_n2.prev = s2_n1;
s2_n2.next = s2_n3;
s2_n3.prev = s2_n2;
s2_n1.prepend(89);

let s3_n1 = new DLNode(89);
let s3_n2 = new DLNode(53);
let s3_n3 = new DLNode(39);
let s3_n4 = new DLNode(27);
s3_n1.next = s3_n2;
s3_n2.prev = s3_n1;
s3_n2.next = s3_n3;
s3_n3.prev = s3_n2;
s3_n3.next = s3_n4;
s3_n4.prev = s3_n3;
s3_n1.prepend(46);
