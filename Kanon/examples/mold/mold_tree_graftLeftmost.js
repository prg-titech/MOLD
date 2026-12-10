// MOLD Demo (TreeNode graftLeftmost): attach subtree sub as left child of the leftmost node.
// For each call (set test): Add Edge "left" (leftmost -> sub).
class TreeNode {
    constructor(val) {
        this.val = val;
        this.left = null;
        this.right = null;
    }

    graftLeftmost(sub) {
    }
}

let s1_t0 = new TreeNode(107);
let s1_r0 = new TreeNode(253);
let s1_s0 = new TreeNode(31);
s1_t0.right = s1_r0;
s1_t0.graftLeftmost(s1_s0);

let s2_t0 = new TreeNode(211);
let s2_t1 = new TreeNode(113);
let s2_r1 = new TreeNode(173);
let s2_s0 = new TreeNode(41);
let s2_s1 = new TreeNode(47);
s2_t0.left = s2_t1;
s2_t1.right = s2_r1;
s2_s0.right = s2_s1;
s2_t0.graftLeftmost(s2_s0);

let s3_t0 = new TreeNode(307);
let s3_t1 = new TreeNode(191);
let s3_r0 = new TreeNode(419);
let s3_t2 = new TreeNode(131);
let s3_s0 = new TreeNode(61);
let s3_s1 = new TreeNode(59);
s3_t0.left = s3_t1;
s3_t0.right = s3_r0;
s3_t1.left = s3_t2;
s3_s0.left = s3_s1;
s3_t0.graftLeftmost(s3_s0);

let s4_t0 = new TreeNode(503);
let s4_t1 = new TreeNode(331);
let s4_t2 = new TreeNode(227);
let s4_r1 = new TreeNode(401);
let s4_t3 = new TreeNode(109);
let s4_r3 = new TreeNode(157);
let s4_s0 = new TreeNode(71);
s4_t0.left = s4_t1;
s4_t1.left = s4_t2;
s4_t1.right = s4_r1;
s4_t2.left = s4_t3;
s4_t3.right = s4_r3;
s4_t0.graftLeftmost(s4_s0);
