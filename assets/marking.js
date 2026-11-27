/* Local recognition of the reviewed examples. null means assessor judgement is needed. */
const PracticeMarking = (() => {
  const earned = (evidence) => ({ point: 1, evidence });
  const missing = (evidence) => ({ point: 0, evidence });
  const review = (evidence) => ({ point: null, evidence });
  const normalize = (text) =>
    text
      .toLowerCase()
      .replace(/\s/g, "")
      .replace(/[−–]/g, "-")
      .replace(/[×·]/g, "*")
      .replace(/²/g, "^2")
      .replace(/⁴/g, "^4")
      .replace(/π/g, "pi");
  function polynomial(text) {
    if (
      !/^[+-]?(?:\d+(?:\.\d+)?(?:\*?x(?:\^2)?)?|x(?:\^2)?)(?:[+-](?:\d+(?:\.\d+)?(?:\*?x(?:\^2)?)?|x(?:\^2)?))*$/.test(
        text,
      )
    )
      return null;
    const values = new Map();
    for (const [term] of text.matchAll(/[+-]?[^+-]+/g)) {
      const degree = term.includes("^2") ? 2 : Number(term.includes("x"));
      if (values.has(degree)) return null;
      const coefficient = term.replace(/\*?x(?:\^2)?/, "");
      values.set(degree, {
        term,
        value: Number(
          coefficient === "-"
            ? "-1"
            : coefficient === "+" || !coefficient
              ? "1"
              : coefficient,
        ),
      });
    }
    return values;
  }
  function binomial(work, answer) {
    const poly = polynomial(answer || work);
    return [243, -810, 1080].map((value, degree) => {
      const t = poly?.get(degree);
      if (!poly && (work || answer))
        return review(
          "Compare the coefficient in your expansion with the worked line.",
        );
      if (t?.value === value) return earned(t.term);
      if (work && answer)
        return review(
          "Check whether this term was correct in your earlier working.",
        );
      return missing(
        t
          ? "Recheck the sign and coefficient of " + t.term + "."
          : "This term is missing.",
      );
    });
  }

  function pairs(line) {
    // Read a sum of products, allowing reordered factors and a negative factor in brackets.
    const expr = line
      .replace(/\((-?\d+)\)/g, "$1")
      .replace(/\*-([0-9]+)/g, "*~$1");
    if (!/^[+-]?\d+(?:\*~?\d+)?(?:[+-]\d+(?:\*~?\d+)?)*$/.test(expr))
      return null;
    const mappings = new Set();
    let extra = false;
    for (const [term] of expr.matchAll(/[+-]?[^+-]+/g)) {
      const factors = term.replace(/~/g, "-").split("*").map(Number);
      const product = factors.reduce((a, b) => a * b, 1);
      const magnitudes = factors
        .map(Math.abs)
        .sort((a, b) => a - b)
        .join(",");
      if (magnitudes === "16,1080" && product === 17280) mappings.add(0);
      else if (magnitudes === "8,810" && product === -6480) mappings.add(1);
      else if (["243", "1,243"].includes(magnitudes) && product === 243)
        mappings.add(2);
      else extra = true;
    }
    return {
      count: mappings.size,
      extra,
      complete:
        !extra &&
        mappings.size === 3 &&
        expr.match(/[+-]?[^+-]+/g).length === 3,
    };
  }

  function coefficient(work, answer) {
    const lines = work.split("\n").filter(Boolean);
    let square,
      method,
      allPairs,
      unknown = false;
    for (const line of lines) {
      const expr = line.replace(/^(?:\(4\+x\)|\(x\+4\))\^2=/, "");
      const poly = polynomial(expr);
      if (
        poly?.get(0)?.value === 16 &&
        poly.get(1)?.value === 8 &&
        poly.get(2)?.value === 1
      ) {
        square = line;
        continue;
      }
      const calc = /^(?:\[x\^2\]=)?([^=]+)(?:=(-?\d+))?$/.exec(line);
      const products = calc && pairs(calc[1]);
      if (products?.count >= 2) {
        method = calc[1];
        if (products.complete && (!calc[2] || Number(calc[2]) === 11043))
          allPairs = calc[1];
      } else if (!products?.count || products.extra) unknown = true;
    }
    const final = answer.replace(/\*?x\^2$/, "");
    const correct = /^\+?\d+(?:\.0+)?$/.test(final) && Number(final) === 11043;
    const decide = (evidence, hint) =>
      evidence
        ? earned(evidence)
        : unknown || correct
          ? review(hint)
          : missing(hint);
    return [
      decide(
        square,
        "Look for the three coefficients of the expanded square, explicit or implied.",
      ),
      decide(
        method,
        "Identify two correctly matched pairs contributing to x².",
      ),
      correct && allPairs && !unknown
        ? earned(answer)
        : correct || unknown || (answer && !/^-?\d+(?:\.\d+)?$/.test(final))
          ? review(
              "Check that your coefficient follows from valid working, including any implied steps.",
            )
          : missing("Evaluate the signed sum of the three products."),
    ];
  }
  function graph(work, answer) {
    const tokens = (answer || work).split(/[,;\n]/).filter(Boolean);
    const tagged = tokens.every((t) => /^[abc]=[^=]+$/.test(t));
    const values = tagged
      ? Object.fromEntries(tokens.map((t) => t.split("=")))
      : Object.fromEntries(tokens.map((v, i) => ["abc"[i], v]));
    const ambiguous =
      tokens.length > 3 ||
      (tagged && Object.keys(values).length !== tokens.length) ||
      (!tagged && tokens.some((t) => t.includes("=")));
    return ["a", "b", "c"].map((name, i) => {
      const v = values[name];
      if (ambiguous)
        return review("Check which value is assigned to " + name + ".");
      if (!v) return missing("Give the value of " + name + ".");
      let n;
      const pi = /^(\d+(?:\.\d+)?)?\*?pi(?:\/(\d+))?$/.exec(v);
      if (pi) n = (Number(pi[1] || 1) * Math.PI) / Number(pi[2] || 1);
      else if (/^[+-]?\d*\.?\d+$/.test(v)) n = Number(v);
      else
        return review(
          "Compare your equivalent form for " + name + " with the scheme.",
        );
      const target = [2, Math.PI / 4, 1][i];
      return Number.isFinite(n) && n.toPrecision(3) === target.toPrecision(3)
        ? earned(name + " = " + v)
        : work && answer
          ? review("Check the graph reading in your working.")
          : missing("Read " + name + " again from the graph.");
    });
  }
  function identity(work, answer) {
    const steps = (work + "\n" + answer)
      .replace(
        /(sin|cos|tan)\^([24])(?:θ|theta)/g,
        (_, fn, p) => fn[0] + "^" + p,
      )
      .replace(/(sin|cos|tan)(?:θ|theta)/g, (_, fn) => fn[0])
      .replace(/\*/g, "")
      .split(/[=≡\n]/)
      .filter(Boolean);
    const forms = [
      "3t^2+5s^2",
      "3s^2/c^2+5s^2",
      "3s^2/(1-s^2)+5s^2",
      "(3s^2+5s^2(1-s^2))/(1-s^2)",
      "(8s^2-5s^4)/(1-s^2)",
    ];
    const path = steps.map((s) => forms.indexOf(s));
    const known = path.every((x) => x >= 0);
    const distinct = path.filter((n, i) => n !== path[i - 1]);
    const reverse = distinct.length && distinct[0] === 4;
    if (reverse) distinct.reverse();
    const ordered =
      known && distinct.every((v, i) => !i || distinct[i - 1] < v);
    const applied = ordered && path.some((i) => i === 1 || i === 2);
    const reduced = ordered && path.some((i) => i === 2 || i === 3);
    const complete =
      ordered &&
      (!reverse || distinct[0] === 0) &&
      distinct.includes(3) &&
      distinct.includes(4) &&
      applied &&
      reduced;
    const mark = (ok, index, hint) =>
      ok
        ? earned(forms[index])
        : known && ordered
          ? missing(hint)
          : review(hint);
    return [
      mark(
        applied,
        path.includes(1) ? 1 : 2,
        "Show the tangent substitution in the given expression.",
      ),
      mark(
        reduced,
        path.includes(2) ? 2 : 3,
        "Show where the cosine denominator becomes 1 − sin²θ.",
      ),
      mark(
        complete,
        3,
        "The result is given. Check each algebraic step joining the two sides.",
      ),
    ];
  }
  function integral(work, answer) {
    // Parse the two powers and a constant without evaluating student code.
    const simplify = (text) =>
      text
        .replace(/(?:sqrt\(x\)|√\(?x\)?|x\^\(1\/2\)|x\^0\.5)/g, "u")
        .replace(/x\^2/g, "v")
        .replace(/\*/g, "");
    function curve(line) {
      const expression = simplify(line).replace(/^y=/, "");
      const terms = expression.match(/[+-]?[^+-]+/g);
      if (!terms || terms.join("") !== expression) return null;
      const found = {};
      for (const term of terms) {
        const match = /^([+-]?)(\d*\.?\d*)([uvck])(?:\/(\d+))?$/.exec(term);
        const power = match ? match[3] : "constant";
        if (power in found || (!match && !/^[+-]?\d+(?:\.\d+)?$/.test(term)))
          return null;
        const value = match
          ? ((match[1] === "-" ? -1 : 1) * Number(match[2] || 1)) /
            Number(match[4] || 1)
          : Number(term);
        found[power] = { term, value };
      }
      return found.u || found.v ? found : null;
    }
    const lines = work.split("\n").filter(Boolean);
    const definiteForms = [
      "y-6=6(u-2)-(v-16)/2",
      "y-6=6u-v/2-(12-8)",
      "y=6+6(u-2)-(v-16)/2",
    ];
    const definite = lines.find((line) =>
      definiteForms.includes(simplify(line)),
    );
    const all = [...lines, answer].map(curve).filter(Boolean);
    if (definite) all.push(curve("6sqrt(x)-x^2/2"));
    const root = all.find((p) => p.u?.value === 6);
    const square = all.find((p) => p.v?.value === -0.5);
    let method = definite;
    for (const p of all) {
      if (method) break;
      const a = p.u?.value,
        b = p.v?.value;
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      const sum = String(a * 2) + (b >= 0 ? "+" : "") + String(b * 16);
      const applied =
        p.u.term.replace("u", "sqrt(4)") +
        (b >= 0 ? "+" : "") +
        p.v.term.replace("v", "4^2");
      const sums = [sum, applied];
      if (p.c || p.k) sums.push(String(a * 2 + b * 16));
      method = lines.find((l) =>
        sums.some((expr) =>
          ["c", "k"].some((k) =>
            ["6=" + expr + "+" + k, expr + "+" + k + "=6"].includes(
              l.replace(/\*/g, "").replace(/√4/g, "sqrt(4)"),
            ),
          ),
        ),
      );
      if (method) break;
    }
    const final = curve(answer);
    const correctForm =
      final?.u?.value === 6 &&
      final?.v?.value === -0.5 &&
      final?.constant?.value === 2 &&
      !final.c &&
      !final.k;
    const constant =
      correctForm || [answer, ...lines].some((l) => /^(c|k)=2$/.test(l));
    const unknown = lines.some(
      (l) => !curve(l) && l !== method && !/^(c|k)=[+-]?\d+(?:\.\d+)?$/.test(l),
    );
    const mark = (evidence, hint, uncertain = false) =>
      evidence
        ? earned(evidence)
        : unknown || uncertain
          ? review(hint)
          : missing(hint);
    return [
      mark(root?.u.term, "Use the power rule on 3/√x.", !!answer && !final),
      mark(
        square?.v.term,
        "Integrate −x using the power rule.",
        !!answer && !final,
      ),
      mark(
        method,
        "Find the line that substitutes x = 4 and y = 6, keeping the constant.",
        !!final && !method,
      ),
      mark(
        constant &&
          method &&
          root &&
          square &&
          !unknown &&
          (correctForm || /^(c|k)=2$/.test(answer)) &&
          (answer || "C = 2"),
        "Solve for the constant and check the curve passes through (4, 6).",
        constant || (!final && !!answer),
      ),
    ];
  }
  const checkers = { binomial, coefficient, graph, identity, integral };
  function check(type, work, answer) {
    const lines = work.split(/\r?\n/).map(normalize).filter(Boolean).join("\n");
    return checkers[type](lines, normalize(answer));
  }
  return { check };
})();
if (typeof module !== "undefined") module.exports = PracticeMarking;
