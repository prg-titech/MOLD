// MOLD Demo (DLNode removeAt): bypass node at interior index i (1 <= i <= len - 2).
// For each call (set test): Edit Edge node[i-1].next -> node[i+1] and Edit Edge node[i+1].prev -> node[i-1].
class DLNode {
    constructor(val) {
        this.val = val;
        this.prev = null;
        this.next = null;
    }

    removeAt(i) {
    }
}

let s1_n1 = new DLNode(39);
let s1_n2 = new DLNode(27);
let s1_n3 = new DLNode(53);
let s1_n4 = new DLNode(89);
let s1_n5 = new DLNode(46);
let s1_n6 = new DLNode(60);
let s1_n7 = new DLNode(18);
s1_n1.next = s1_n2;
s1_n2.prev = s1_n1;
s1_n2.next = s1_n3;
s1_n3.prev = s1_n2;
s1_n3.next = s1_n4;
s1_n4.prev = s1_n3;
s1_n4.next = s1_n5;
s1_n5.prev = s1_n4;
s1_n5.next = s1_n6;
s1_n6.prev = s1_n5;
s1_n6.next = s1_n7;
s1_n7.prev = s1_n6;
s1_n1.removeAt(2);

let s2_n1 = new DLNode(39);
let s2_n2 = new DLNode(27);
let s2_n4 = new DLNode(89);
let s2_n5 = new DLNode(46);
let s2_n6 = new DLNode(60);
let s2_n7 = new DLNode(18);
let s2_n3 = new DLNode(53);
s2_n1.next = s2_n2;
s2_n2.prev = s2_n1;
s2_n2.next = s2_n4;
s2_n4.prev = s2_n2;
s2_n4.next = s2_n5;
s2_n5.prev = s2_n4;
s2_n5.next = s2_n6;
s2_n6.prev = s2_n5;
s2_n6.next = s2_n7;
s2_n7.prev = s2_n6;
s2_n3.prev = s2_n2;
s2_n3.next = s2_n4;
s2_n1.removeAt(3);

let s3_n1 = new DLNode(39);
let s3_n2 = new DLNode(27);
let s3_n4 = new DLNode(89);
let s3_n6 = new DLNode(60);
let s3_n7 = new DLNode(18);
let s3_n3 = new DLNode(53);
let s3_n5 = new DLNode(46);
s3_n1.next = s3_n2;
s3_n2.prev = s3_n1;
s3_n2.next = s3_n4;
s3_n4.prev = s3_n2;
s3_n4.next = s3_n6;
s3_n6.prev = s3_n4;
s3_n6.next = s3_n7;
s3_n7.prev = s3_n6;
s3_n3.prev = s3_n2;
s3_n3.next = s3_n4;
s3_n5.prev = s3_n4;
s3_n5.next = s3_n6;
s3_n1.removeAt(1);
