// MOLD Demo (TreeNode detachLeftmost): detach the leftmost node from its parent.
// For each call (set test): Delete Edge "left" (parentOfLeftmost -> leftmost).
class TreeNode {
    constructor(val) {
        this.val = val;
        this.left = null;
        this.right = null;
    }

    detachLeftmost() {
    }
}

let s1_t0 = new TreeNode(211);
let s1_t1 = new TreeNode(113);
s1_t0.left = s1_t1;
s1_t0.detachLeftmost();

let s2_t0 = new TreeNode(307);
let s2_r0 = new TreeNode(419);
let s2_t1 = new TreeNode(191);
let s2_r1 = new TreeNode(251);
let s2_t2 = new TreeNode(131);
s2_t0.left = s2_t1;
s2_t0.right = s2_r0;
s2_t1.left = s2_t2;
s2_t1.right = s2_r1;
s2_t0.detachLeftmost();

let s3_t0 = new TreeNode(503);
let s3_t1 = new TreeNode(331);
let s3_t2 = new TreeNode(227);
let s3_r2 = new TreeNode(281);
let s3_t3 = new TreeNode(109);
s3_t0.left = s3_t1;
s3_t1.left = s3_t2;
s3_t2.left = s3_t3;
s3_t2.right = s3_r2;
s3_t0.detachLeftmost();
