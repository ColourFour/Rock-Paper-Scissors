const assert = require("node:assert/strict");
const { check } = require("../assets/marking.js");

// Author-marked synthetic responses. null denotes a criterion requiring review.
const tests = [
  [
    "integral",
    "y-6=6(sqrt(x)-2)-(x^2-16)/2",
    "y=6sqrt(x)-x^2/2+2",
    [1, 1, 1, 1],
  ],
  [
    "integral",
    "y=6sqrt(x)-x^2/2+c\n6=6sqrt(4)-4^2/2+c",
    "y=6sqrt(x)-x^2/2+2",
    [1, 1, 1, 1],
  ],
  [
    "integral",
    "y=6sqrt(x)-x^2/2+C\n6=12-8+C",
    "y=6sqrt(x)-x^2/2+2",
    [1, 1, 1, 1],
  ],
  ["integral", "y=6x^(1/2)-0.5x^2+k\n12-8+k=6", "k=2", [1, 1, 1, 1]],
  [
    "integral",
    "y=6sqrt(x)-x^2/2+C\n6=12-8+C",
    "y=6sqrt(x)-x^2/2+3",
    [1, 1, 1, 0],
  ],
  [
    "integral",
    "y=3sqrt(x)-x^2/2+C\n6=6-8+C",
    "y=3sqrt(x)-x^2/2+8",
    [0, 1, 1, 0],
  ],
  ["integral", "", "y=6sqrt(x)-x^2/2+2", [1, 1, null, null]],
  [
    "integral",
    "I integrated from 4 to x using the initial condition.",
    "y=6sqrt(x)-x^2/2+2",
    [1, 1, null, null],
  ],

  ["binomial", "", "243 - 810x + 1080x²", [1, 1, 1]],
  ["binomial", "", "243 - 810x - 1080x²", [1, 1, 0]],
  ["binomial", "", "243 + 1080x²", [1, 0, 1]],
  ["binomial", "", "(3-2x)^5", [null, null, null]],
  ["binomial", "", "", [0, 0, 0]],
  [
    "coefficient",
    "(4+x)^2=16+8x+x²\n16*1080 + 8*(-810) + 243",
    "11043",
    [1, 1, 1],
  ],
  ["coefficient", "(x+4)^2=x²+8x+16\n243+1080*16-810*8", "11043x²", [1, 1, 1]],
  ["coefficient", "16+8x+x^2\n16*1080-8*810+243=11053", "11053", [1, 1, 0]],
  ["coefficient", "16*1080+8*(-810)", "10800", [0, 1, 0]],
  ["coefficient", "16*1080+16*1080", "34560", [0, 0, 0]],
  ["coefficient", "", "11043", [null, null, null]],
  ["coefficient", "16+8x+x²\n243+16*1080+8*(-810)+99", "11043", [1, 1, null]],
  [
    "coefficient",
    "I differentiated the product twice and divided by two.",
    "11043",
    [null, null, null],
  ],
  ["graph", "", "a=2, b=π/4, c=1", [1, 1, 1]],
  ["graph", "", "2,2pi/8,1", [1, 1, 1]],
  ["graph", "", "c=1, b=0.785, a=2", [1, 1, 1]],
  ["graph", "", "2,pi/2,1", [1, 0, 1]],
  ["graph", "", "a=2, a=99, c=1", [null, null, null]],
  [
    "identity",
    "3s^2/c^2+5s^2\n3s^2/(1-s^2)+5s^2\n(3s^2+5s^2(1-s^2))/(1-s^2)",
    "(8s^2-5s^4)/(1-s^2)",
    [1, 1, 1],
  ],
  [
    "identity",
    "(8s^2-5s^4)/(1-s^2)=(3s^2+5s^2(1-s^2))/(1-s^2)\n3s^2/(1-s^2)+5s^2\n3s^2/c^2+5s^2",
    "3t^2+5s^2",
    [1, 1, 1],
  ],
  ["identity", "3sin²θ/cos²θ + 5sin²θ", "", [1, 0, 0]],
  ["identity", "", "3tan²θ+5sin²θ ≡ (8sin²θ-5sin⁴θ)/(1-sin²θ)", [0, 0, 0]],
  [
    "identity",
    "Let u=cos(2theta), using a double-angle identity",
    "proved",
    [null, null, null],
  ],
];
for (const [type, work, answer, expected] of tests) {
  assert.deepEqual(
    check(type, work, answer).map((row) => row.point),
    expected,
    JSON.stringify({ type, work, answer }),
  );
}
console.log(
  tests.length + " author-marked responses matched criterion by criterion",
);
