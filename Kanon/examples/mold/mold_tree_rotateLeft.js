// MOLD Demo (TreeNode rotateLeft): left rotation returning new subtree root.
// For each call (set test): Edit Edge this.right -> x.left, Edit Edge x.left -> this, Drag Edge "return" -> x.
class TreeNode {
    constructor(val) {
        this.val = val;
        this.left = null;
        this.right = null;
    }

    rotateLeft() {
    }
}

let s1_t0 = new TreeNode(107);
let s1_t1 = new TreeNode(253);
let s1_t2 = new TreeNode(181);
s1_t0.right = s1_t1;
s1_t1.left = s1_t2;
s1_t0.rotateLeft();

let s2_t0 = new TreeNode(211);
let s2_t3 = new TreeNode(113);
let s2_t1 = new TreeNode(317);
let s2_t2 = new TreeNode(263);
let s2_t4 = new TreeNode(419);
s2_t0.left = s2_t3;
s2_t0.right = s2_t1;
s2_t1.left = s2_t2;
s2_t1.right = s2_t4;
s2_t0.rotateLeft();
