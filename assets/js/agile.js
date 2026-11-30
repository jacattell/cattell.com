// "Choose an agile approach" (/agile/). Each question is its own page. The answers
// travel in the page address, so nothing is sent to a server or stored. This file
// copies earlier answers into each question's form, checks an answer was chosen,
// and works out the suggestion on the result page. The questions and points come
// from data/agile.yaml when the site is built.
(() => {
  const DATA = {{ . | jsonify }};
  const questions = DATA.questions;
  const approaches = Object.fromEntries(DATA.approaches.map((a) => [a.key, a]));
  const params = new URLSearchParams(location.search);

  const answers = {};
  for (const q of questions) {
    const v = params.get(q.key);
    if (v !== null && q.options.some((o) => o.value === v)) answers[q.key] = v;
  }
  const query = (extra = {}) => {
    const p = new URLSearchParams();
    for (const q of questions) if (answers[q.key] !== undefined) p.set(q.key, answers[q.key]);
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
      if (q.key !== key && answers[q.key] !== undefined) form.prepend(el("input", { type: "hidden", name: q.key, value: answers[q.key] }));
    }
    if (answers[key] !== undefined) {
      const chosen = [...form.elements[key]].find((r) => r.value === answers[key]);
      if (chosen) chosen.checked = true;
    }
    // Coming from "Change" on the result page: go straight back there.
    if (params.get("from") === "result") form.action = "/agile/result/";
    const back = document.querySelector("[data-agile-back]");
    if (back) back.href = back.getAttribute("href") + query();

    const summary = form.querySelector(".agile-error-summary");
    const message = form.querySelector(".agile-error-message");
    const fieldset = form.querySelector("fieldset");
    form.addEventListener("submit", (event) => {
      if ([...form.elements[key]].some((r) => r.checked)) return;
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
  const chosen = questions.filter((q) => answers[q.key] !== undefined).map((q) => ({ q, o: q.options.find((o) => o.value === answers[q.key]) }));
  for (const { o } of chosen) for (const [k, n] of Object.entries(o.points || {})) if (k in scores) scores[k] += n;

  const ranked = DATA.approaches.filter((a) => a.main).sort((a, b) => scores[b.key] - scores[a.key]);
  const [top, next] = ranked;
  const reasons = chosen.filter(({ o }) => o.why && (o.points || {})[top.key] > 0).map(({ o }) => o.why);
  const extras = [];
  if (scores.xp >= 3) extras.push(approaches.xp);
  if (scores.governance >= 2) extras.push(approaches.governance);

  box.append(
    el("div", { className: "agile-panel" }, el("p", { className: "agile-panel-label", textContent: "Try" }), el("p", { className: "agile-panel-name", textContent: top.name })),
    el("p", { textContent: top.summary }),
  );
  if (reasons.length) box.append(el("h2", { textContent: "Why this fits" }), el("ul", {}, ...reasons.map((r) => el("li", { textContent: r }))));
  box.append(el("p", {}, el("strong", { textContent: "Watch out: " }), top.watch));
  box.append(el("p", {}, el("a", { href: `#approach-${top.key}`, textContent: `More about ${top.name}` })));
  if (extras.length) {
    box.append(el("h2", { textContent: "Add to it" }));
    for (const x of extras) box.append(el("p", {}, el("strong", { textContent: `${x.name}: ` }), x.summary, " ", el("a", { href: `#approach-${x.key}`, textContent: `More about ${x.name}` })));
  }
  if (next && scores[next.key] > 0) {
    box.append(el("h2", { textContent: "Also consider" }), el("p", {}, el("strong", { textContent: `${next.name}: ` }), `good for ${next.good.charAt(0).toLowerCase()}${next.good.slice(1)} `, el("a", { href: `#approach-${next.key}`, textContent: `More about ${next.name}` })));
  }

  box.append(el("h2", { textContent: "Your answers" }));
  const list = el("dl", { className: "agile-answers" });
  for (const q of questions) {
    const o = q.options.find((x) => x.value === answers[q.key]);
    list.append(el("div", { className: "agile-answer" },
      el("dt", { textContent: q.title }),
      el("dd", { textContent: o ? o.text : "Not answered" }),
      el("dd", { className: "agile-change" }, el("a", { href: `/agile/${q.key}/${query({ from: "result" })}` }, "Change", el("span", { className: "visually-hidden", textContent: ` your answer to: ${q.title}` }))),
    ));
  }
  box.append(list);

  document.querySelector(".agile-no-answers").hidden = true;
  box.hidden = false;
})();
