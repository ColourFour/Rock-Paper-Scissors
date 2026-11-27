/* One browser-local draft per canonical question and part. */
const PracticeAttempt = (() => {
  const node = (id) => document.getElementById(id);
  const form = node("attempt");
  const choose = node("attempt-part");
  const result = node("feedback");
  const work = node("working");
  const answer = node("final-answer");
  const memory = new Map();
  let current, data, key;
  function record() {
    if (memory.has(key)) return memory.get(key);
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch {
      return {};
    }
  }
  function write(checked) {
    const draft = { work: work.value, answer: answer.value, checked };
    memory.set(key, draft);
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      node("storage-note").textContent =
        "Working is available in this tab until it closes.";
    }
  }
  function edit() {
    write(false);
    result.replaceChildren();
  }
  function openPart() {
    key =
      "colourfour:practice:v1:" +
      (current.uid || current.id) +
      "/" +
      choose.value;
    const draft = record();
    work.value = draft.work || "";
    answer.value = draft.answer || "";
    node("entry-hint").textContent = data?.rubric?.[choose.value]?.hint || "";
    result.replaceChildren();
    if (draft.checked) feedback();
  }
  function show(q, detail) {
    current = q;
    data = detail;
    const parts = Object.keys(data?.rubric || {});
    choose.replaceChildren();
    for (const name of parts.length ? parts : ["question"]) {
      choose.add(
        new Option(
          name === "question" ? "Whole question" : "Part (" + name + ")",
          name,
        ),
      );
    }
    const target = location.hash.replace("#part-", "");
    if (parts.includes(target)) choose.value = target;
    node("part-choice").hidden = parts.length <= 1;
    form.hidden = false;
    openPart();
  }
  function add(tag, text, parent = result) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function feedback() {
    result.replaceChildren();
    const rubric = data?.rubric?.[choose.value];
    const marks = rubric?.checker
      ? PracticeMarking.check(rubric.checker, work.value, answer.value)
      : null;
    if (!rubric) {
      add("h3", "Guided self-check");
      add(
        "p",
        current.markSchemeImage
          ? "Compare each part with the mark scheme. Identify the method you used, then check substitutions, arithmetic and final accuracy."
          : "The mark scheme is under review. Check the requested result, units and method with your teacher.",
      );
      if (current.markSchemeImage) {
        const open = add("button", "Open mark scheme");
        open.type = "button";
        open.onclick = () => {
          if (!state.solutionVisible) toggleSolution();
          elements.solution.scrollIntoView({ block: "nearest" });
        };
      }
      return;
    }
    const earned = marks?.filter((m) => m.point === 1).length;
    const pending = marks?.filter((m) => m.point === null).length;
    add(
      "h3",
      !marks
        ? "Guided self-check"
        : pending
          ? earned +
            " confirmed · " +
            pending +
            " to review · " +
            marks.length +
            " available"
          : earned + " / " + marks.length + " marks",
    );
    add("p", data.citation);
    const list = add("ul", "");
    rubric.criteria.forEach((criterion, i) => {
      const mark = marks?.[i];
      const li = add("li", "", list);
      add(
        "strong",
        (mark?.point === 1
          ? "1 mark"
          : mark?.point === 0
            ? "0 marks"
            : "Self-check") +
          " · " +
          criterion,
        li,
      );
      if (mark) add("p", mark.evidence, li);
      if (mark?.point == null) {
        const label = add("label", "", li);
        const tick = document.createElement("input");
        tick.type = "checkbox";
        label.append(tick, " I compared this step with the solution.");
      }
    });
    add("h4", "Worked solution");
    const steps = add("ol", "");
    rubric.steps.forEach((step) => add("li", step, steps));
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    write(true);
    feedback();
  });
  work.addEventListener("input", edit);
  answer.addEventListener("input", edit);
  choose.addEventListener("change", openPart);
  window.addEventListener("storage", (event) => {
    if (current && (!event.key || event.key === key)) {
      memory.delete(key);
      openPart();
    }
  });
  return { show };
})();
