// MOLD Demo (TreeNode rotateLeftRight): AVL LR double rotation returning new root.
// For each call (set test): Edit y.right -> t2, this.left -> t3, x.left -> y, x.right -> this, return x.
class TreeNode {
    constructor(val) {
        this.val = val;
        this.left = null;
        this.right = null;
    }

    rotateLeftRight() {
    }
}

let s1_t0 = new TreeNode(503);
let s1_t1 = new TreeNode(201);
let s1_t2 = new TreeNode(353);
let s1_t3 = new TreeNode(281);
let s1_t4 = new TreeNode(419);
s1_t0.left = s1_t1;
s1_t1.right = s1_t2;
s1_t2.left = s1_t3;
s1_t2.right = s1_t4;
s1_t0.rotateLeftRight();

let s2_t0 = new TreeNode(607);
let s2_t5 = new TreeNode(709);
let s2_t1 = new TreeNode(307);
let s2_t6 = new TreeNode(151);
let s2_t2 = new TreeNode(457);
let s2_t3 = new TreeNode(389);
let s2_t4 = new TreeNode(521);
s2_t0.left = s2_t1;
s2_t0.right = s2_t5;
s2_t1.left = s2_t6;
s2_t1.right = s2_t2;
s2_t2.left = s2_t3;
s2_t2.right = s2_t4;
s2_t0.rotateLeftRight();
