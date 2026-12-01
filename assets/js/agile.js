// "Choose an agile approach" (/agile/). Each question is its own page. The answers
// travel in the page address, so nothing is sent to a server or stored. This file
// copies earlier answers into each question's form, checks an answer was chosen,
// and works out the suggestion on the result page. The questions and points come
// from data/agile.yaml when the site is built.
(() => {
  const DATA = {{ . | jsonify }};
  const questions = DATA.questions;
    const params = new URLSearchParams(location.search);

  // answers[key] is a list of chosen values. Most questions allow one answer;
  // questions marked "multiple" allow several. "exclusive" answers stand alone.
  const answers = {};
  for (const q of questions) {
    let values = [...new Set(params.getAll(q.key))].filter((v) => q.options.some((o) => o.value === v));
    if (!q.multiple) values = values.slice(0, 1);
    const alone = values.find((v) => q.options.find((o) => o.value === v).exclusive);
    if (alone) values = [alone];
    if (values.length) answers[q.key] = values;
  }
  const query = (extra = {}) => {
    const p = new URLSearchParams();
    for (const q of questions) for (const v of answers[q.key] || []) p.append(q.key, v);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    const s = p.toString();
    return s ? `?${s}` : "";
  };
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  };

  // ---------- a question page ----------
  const form = document.querySelector("form[data-agile-question]");
  if (form) {
    const key = form.dataset.agileQuestion;
    for (const q of questions) {
      if (q.key !== key) for (const v of answers[q.key] || []) form.prepend(el("input", { type: "hidden", name: q.key, value: v }));
    }
    const inputs = [...form.querySelectorAll(`input[name="${key}"]`)];
    for (const input of inputs) input.checked = (answers[key] || []).includes(input.value);
    // Ticking an "exclusive" box (such as "I do not know") clears the others, and the other way round.
    for (const input of inputs) {
      if (input.type !== "checkbox") continue;
      input.addEventListener("change", () => {
        if (!input.checked) return;
        const alone = input.hasAttribute("data-exclusive");
        for (const other of inputs) if (other !== input && (alone || other.hasAttribute("data-exclusive"))) other.checked = false;
      });
    }
    // Coming from "Change" on the result page: go straight back there.
    if (params.get("from") === "result") form.action = "/agile/result/";
    const back = document.querySelector("[data-agile-back]");
    if (back) back.href = back.getAttribute("href") + query();

    const summary = form.querySelector(".agile-error-summary");
    const message = form.querySelector(".agile-error-message");
    const fieldset = form.querySelector("fieldset");
    form.addEventListener("submit", (event) => {
      if (inputs.some((r) => r.checked)) return;
      event.preventDefault();
      summary.hidden = false;
      message.hidden = false;
      fieldset.classList.add("agile-field-error");
      const described = fieldset.getAttribute("aria-describedby");
      if (!described.includes(message.id)) fieldset.setAttribute("aria-describedby", `${described} ${message.id}`);
      if (!document.title.startsWith("Error: ")) document.title = `Error: ${document.title}`;
      summary.focus();
    });
    form.addEventListener("change", () => {
      if (summary.hidden) return;
      summary.hidden = true;
      message.hidden = true;
      fieldset.classList.remove("agile-field-error");
      document.title = document.title.replace(/^Error: /, "");
    });
    return;
  }

  // ---------- the result page ----------
  const box = document.querySelector(".agile-suggestion");
  if (!box || Object.keys(answers).length === 0) return;

  const scores = Object.fromEntries(DATA.approaches.map((a) => [a.key, 0]));
  // Each question counts the same: with several answers, their points are averaged.
  const chosen = questions.filter((q) => answers[q.key]).flatMap((q) => answers[q.key].map((v) => ({ q, o: q.options.find((o) => o.value === v), share: 1 / answers[q.key].length })));
  for (const { o, share } of chosen) for (const [k, n] of Object.entries(o.points || {})) if (k in scores) scores[k] += n * share;
  if ("mixed" in scores && questions.some((q) => q.multiple && (answers[q.key] || []).length > 1)) scores.mixed = 1;

  const ranked = DATA.approaches.filter((a) => a.main).sort((a, b) => scores[b.key] - scores[a.key]);
  const [top, next] = ranked;
  const reasons = chosen.filter(({ o }) => o.why && (o.points || {})[top.key] > 0).map(({ o }) => o.why);
  const extras = DATA.approaches.filter((a) => a.addon !== undefined && scores[a.key] >= a.addon);
  const more = (a) => (a.list === false ? [] : [" ", el("a", { href: `#approach-${a.key}`, textContent: `More about ${a.name}` })]);

  box.append(
    el("div", { className: "agile-panel" }, el("p", { className: "agile-panel-label", textContent: "Try" }), el("p", { className: "agile-panel-name", textContent: top.name })),
    el("p", { textContent: top.summary }),
  );
  if (reasons.length) box.append(el("h2", { textContent: "Why this fits" }), el("ul", {}, ...reasons.map((r) => el("li", { textContent: r }))));
  box.append(el("p", {}, el("strong", { textContent: "Watch out: " }), top.watch));
  box.append(el("p", {}, el("a", { href: `#approach-${top.key}`, textContent: `More about ${top.name}` })));
  if (extras.length) {
    box.append(el("h2", { textContent: "Also think about" }));
    for (const x of extras) box.append(el("p", {}, el("strong", { textContent: `${x.name}: ` }), x.summary, ...more(x)));
  }
  if (next && scores[next.key] > 0) {
    box.append(el("h2", { textContent: "Also consider" }), el("p", {}, el("strong", { textContent: `${next.name}: ` }), `good for ${next.good.charAt(0).toLowerCase()}${next.good.slice(1)}`, ...more(next)));
  }

  box.append(el("h2", { textContent: "Your answers" }));
  const list = el("dl", { className: "agile-answers" });
  for (const q of questions) {
    const texts = (answers[q.key] || []).map((v) => q.options.find((x) => x.value === v).text);
    list.append(el("div", { className: "agile-answer" },
      el("dt", { textContent: q.title }),
      el("dd", {}, ...(texts.length ? texts.map((t) => el("span", { className: "agile-answer-value", textContent: t })) : ["Not answered"])),
      el("dd", { className: "agile-change" }, el("a", { href: `/agile/${q.key}/${query({ from: "result" })}` }, "Change", el("span", { className: "visually-hidden", textContent: ` your answer to: ${q.title}` }))),
    ));
  }
  box.append(list);

  document.querySelector(".agile-no-answers").hidden = true;
  box.hidden = false;
})();
