/* Local, versioned practice data. Only the current family and opened paper are fetched. */
window.PracticeCatalog = (() => {
  const root = "../data/practice-v1/";
  const cache = new Map();
  let paperFiles = {};

  async function json(file, optional = false) {
    const res = await fetch(root + file);
    if (optional && res.status === 404) return null;
    if (!res.ok) throw new Error(`Could not load practice data (${res.status})`);
    return res.json();
  }

  let canonicalSubtopics = new Set();

  async function load(family) {
    const manifest = await json("manifest.json", true);
    if (!manifest) return null;
    if (manifest.schema !== "caie.practice-site.v1") throw new Error("Unsupported practice catalogue");
    const data = await json(manifest.families[family].file);
    paperFiles = data.details;
    canonicalSubtopics = new Set(Object.values(data.subtopicLabels || {}));
    const course = {p1: "p1", p3: "p3", p4: "m1", p5: "s1"}[family];
    const alias = topic => topicAliases[family]?.[`9709_${course}_topic_${topic}`] || topic;
    return data.rows.map(row => ({
      uid: row.id, id: row.legacy, paperFamily: family, paper: row.paper,
      questionNumber: row.n, marks: row.marks, stars: row.stars,
      topic: alias(row.topic), coverage: [...new Set([row.topic, ...row.coverage].map(alias))],
      placements: Object.entries(row.placements || {}).map(([topic, skills]) => ({
        topic: alias(topic), skills: Object.entries(skills).map(([id, parts]) => ({
          id, label: data.subtopicLabels[id], parts,
          role: id === row.principalSkill ? "principal" : row.coPrincipalSkills?.includes(id) ? "joint principal" : row.supportingSkills?.includes(id) ? "supporting" : null,
          provisional: row.provisionalSkills?.includes(id)
        }))
      })),
      wholeQuestionStars: row.wholeQuestionStars, taxonomyStatus: row.taxonomyStatus, starTopic: row.starTopic && alias(row.starTopic),
      subtopics: row.subtopics, topicReview: row.topicReview, hasText: row.hasText,
      hasSchemeText: row.hasSchemeText, questionImage: imageUrl(row.questionImage),
      markSchemeImage: row.schemeImage ? imageUrl(row.schemeImage) : null,
    }));
  }

  async function detail(q) {
    const file = paperFiles[q.paper].file;
    if (!cache.has(file)) {
      cache.set(file, json(file).catch(err => { cache.delete(file); throw err; }));
    }
    return (await cache.get(file))[q.uid];
  }

  const ns = "http://www.w3.org/1998/Math/MathML";
  const tags = new Set(["mi", "mn", "mo", "mrow", "msup", "mfrac", "msqrt"]);
  function mathNode([tag, ...children]) {
    if (!tags.has(tag)) throw new Error("Unsupported math element");
    const node = document.createElementNS(ns, tag);
    for (const child of children) node.append(Array.isArray(child) ? mathNode(child) : child);
    return node;
  }

  function appendText(node, text, expressions) {
    const spans = expressions.map(expr => ({at: text.indexOf(expr.source), length: expr.source.length, tree: expr.mathml}))
      .filter(span => span.at >= 0);
    for (const m of text.matchAll(/([0-9]+(?:\.[0-9]+)?|[A-Za-z])\^\{([-+]?\d+)\}/g)) {
      if (!spans.some(s => m.index >= s.at && m.index < s.at + s.length)) {
        spans.push({at: m.index, length: m[0].length, tree: ["msup", [/\d/.test(m[1]) ? "mn" : "mi", m[1]], ["mn", m[2]]]});
      }
    }
    let cursor = 0;
    for (const span of spans.sort((a, b) => a.at - b.at)) {
      node.append(text.slice(cursor, span.at));
      const math = document.createElementNS(ns, "math");
      math.append(mathNode(span.tree));
      node.append(math);
      cursor = span.at + span.length;
    }
    node.append(text.slice(cursor));
  }

  function showText(el, data) {
    if (data.scanNote) {
      const note = document.createElement("p");
      note.textContent = data.scanNote;
      el.append(note);
    }
    const chars = Array.from(data.text);
    const offsets = data.parts.every(part => part.range) ? data.parts.map(part => part.range[0]) : [];
    const boundaries = [...new Set([0, ...offsets, chars.length])];
    for (let i = 1; i < boundaries.length; i++) {
      const p = document.createElement("p");
      const part = data.parts.find(part => part.range?.[0] === boundaries[i - 1]);
      if (part) p.id = "part-" + part.label;
      appendText(p, chars.slice(boundaries[i - 1], boundaries[i]).join(""), data.math);
      if (part) {
        const link = document.createElement("a");
        link.href = "#" + p.id;
        link.className = "part-link";
        link.textContent = "¶";
        link.setAttribute("aria-label", "Link to part " + part.label);
        p.append(" ", link);
      }
      el.append(p);
    }
  }

  async function render(q) {
    const el = document.querySelector("#question-text");
    const original = document.querySelector("#original-scan");
    const scan = document.querySelector("#question-scan");
    const img = elements.questionImage;
    el.hidden = true;
    el.replaceChildren();
    original.open = false;
    original.hidden = true;
    scan.hidden = true;
    img.removeAttribute("src");
    document.querySelector("#scheme-transcript").hidden = true;
    function showScan() { scan.hidden = false; img.src = q.questionImage; }
    original.ontoggle = () => {
      if (state.current !== q || original.hidden) return;
      if (original.open) showScan();
      else scan.hidden = true;
    };
    if (q.hasText) {
      try {
        const data = await detail(q);
        if (state.current !== q) return;
        showText(el, data);
        el.hidden = false;
        if (location.hash.startsWith("#part-")) {
          document.getElementById(location.hash.slice(1))?.scrollIntoView({block: "nearest"});
        }
        if (!data.visual) { original.hidden = false; return; }
      } catch {
        if (state.current !== q) return;
      }
    }
    showScan();
  }

  async function solution(q) {
    const transcript = document.querySelector("#scheme-transcript");
    transcript.hidden = true;
    transcript.open = false;
    if (!q.hasSchemeText) return;
    try {
      const data = await detail(q);
      if (state.current !== q || !state.solutionVisible) return;
      transcript.querySelector("pre").textContent = data.schemeText;
      transcript.hidden = false;
    } catch { /* The checked scan is independently available. */ }
  }
  return {load, render, solution, isCanonicalSubtopic: label => canonicalSubtopics.has(label)};
})();
