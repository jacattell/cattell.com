// "Senior delivery manager test" (/senior-delivery-manager-test/). The answers travel
// in the page address, so nothing is sent to a server or stored. On the result page,
// this file marks the answers and lists the modules to study, weakest first.
// The questions come from data/sdmtest.yaml when the site is built.
(() => {
  const DATA = {{ . | jsonify }};
  const box = document.querySelector(".sdm-plan");
  if (!box) return;
  const params = new URLSearchParams(location.search);
  const questions = DATA.modules.flatMap((m) => m.questions);
  if (!questions.some((q) => params.has(q.key))) return;

  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  };
  const link = (href, text) => el("a", { href, textContent: text });

  // Score each module. A missing or unknown answer counts as "I do not know".
  const results = DATA.modules.map((m, index) => {
    const missed = m.questions.filter((q) => params.get(q.key) !== q.answer);
    return { m, index, right: m.questions.length - missed.length, missed };
  });
  // Lowest score first. Ties: the skill where the senior level asks for more, then curriculum order.
  results.sort((a, b) => a.right - b.right || b.m.weight - a.m.weight || a.index - b.index);
  const total = results.reduce((n, r) => n + r.right, 0);
  const study = results.filter((r) => r.right < r.m.questions.length);
  const strong = results.filter((r) => r.right === r.m.questions.length);
  const label = (r) => (r.right <= 1 ? "Study this first" : "Review this");

  box.append(
    el("div", { className: "agile-panel" },
      el("p", { className: "agile-panel-label", textContent: "Your score" }),
      el("p", { className: "agile-panel-name", textContent: `${total} out of ${questions.length}` })),
  );

  if (study.length) {
    const days = study.reduce((n, r) => n + r.m.days, 0);
    box.append(
      el("h2", { textContent: "What to study, in order" }),
      el("p", { textContent: `Start at the top. The list puts your lowest scores first. If 2 modules have the same score, the one where the senior level asks for more comes first. In the curriculum, these modules take about ${days} working day${days === 1 ? "" : "s"}.` }),
    );
    const list = el("ol", { className: "sdm-order" });
    for (const r of study) {
      const item = el("li", { className: "sdm-module" },
        el("h3", { textContent: r.m.name }),
        el("p", {}, el("strong", { textContent: `${label(r)}: ` }), `${r.right} out of ${r.m.questions.length} right.`),
        el("p", { className: "meta", textContent: `Senior level: ${r.m.level}. Curriculum time: ${r.m.days} day${r.m.days === 1 ? "" : "s"}.` }),
        el("p", {}, "Start with: ", link(r.m.start.url, r.m.start.text), ". Then follow ", link(`/senior-delivery-manager/#${r.m.anchor}`, `the ${r.m.name} module in the curriculum`), "."),
        el("p", { className: "sdm-review-title", textContent: "Questions to review:" }),
        el("ul", {}, ...r.missed.map((q) => {
          const chosen = q.options.find((o) => o.value === params.get(q.key));
          const right = q.options.find((o) => o.value === q.answer);
          return el("li", {},
            el("span", { className: "sdm-q", textContent: q.title }),
            el("span", { className: "sdm-a", textContent: `Your answer: ${chosen ? chosen.text : "I do not know"}` }),
            el("span", { className: "sdm-a", textContent: `Right answer: ${right.text}` }),
            el("span", { className: "sdm-a", textContent: q.why }));
        })),
      );
      list.append(item);
    }
    box.append(list);
  } else {
    box.append(el("h2", { textContent: "What to study" }), el("p", { textContent: "You got every question right. Use the curriculum's \"do\" tasks to practise, and focus on the Expert-level skills." }));
  }

  if (strong.length) {
    box.append(
      el("h2", { textContent: "You know these well" }),
      el("p", { textContent: "You got all 3 questions right. Skim these modules last, or skip them." }),
      el("ul", {}, ...strong.map((r) => el("li", {}, link(`/senior-delivery-manager/#${r.m.anchor}`, r.m.name)))),
    );
  }

  box.append(
    el("h2", { textContent: "Next steps" }),
    el("ul", {},
      el("li", {}, link("/senior-delivery-manager/", "Read the full curriculum")),
      el("li", {}, link("/senior-delivery-manager-test/", "Take the test again")),
    ),
    el("p", { className: "meta", textContent: "This is a quick check of knowledge, not of skill. 3 questions cannot show everything you know. Use it to choose where to start." }),
  );

  document.querySelector(".sdm-no-answers").hidden = true;
  box.hidden = false;
})();
