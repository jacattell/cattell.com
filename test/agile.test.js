// Checks "Choose an agile approach" (/agile/) in the built site (npm test builds it first).
// The result is worked out in the browser, so this runs the built agile.js against a
// tiny pretend page. No packages.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const OUT = "public";
const page = (url) => fs.readFileSync(path.join(OUT, url, "index.html"), "utf8");
const QUESTIONS = ["phase", "work", "certainty", "teams", "priorities", "organisation", "experience", "current", "people", "code"];

test("agile: a start page, one page per question, in order, and a result page", () => {
  assert.match(page("/agile/"), /<a class="button button-start" href="\/agile\/phase\/">Start now<\/a>/);
  QUESTIONS.forEach((key, i) => {
    const html = page(`/agile/${key}/`);
    const next = i === QUESTIONS.length - 1 ? "result" : QUESTIONS[i + 1];
    const back = i === 0 ? "/agile/" : `/agile/${QUESTIONS[i - 1]}/`;
    assert.match(html, new RegExp(`<form class="site-form agile-form" method="get" action="/agile/${next}/" data-agile-question="${key}" novalidate>`), key);
    assert.match(html, new RegExp(`href="${back}" data-agile-back>Back</a>`), key);
    assert.match(html, new RegExp(`Question ${i + 1} of ${QUESTIONS.length}</span><h1 class="agile-question">`), key);
    assert.equal((html.match(/<fieldset/g) || []).length, 1, `${key}: one question per page`);
    assert.ok((html.match(/type="(radio|checkbox)"/g) || []).length >= 3, key);
  });
  assert.match(page("/agile/result/"), /<h2 id="all-approaches">All the approaches<\/h2>/);
});

test("agile: question pages stay out of search results and the sitemap; the start and result pages don't", () => {
  for (const key of QUESTIONS) assert.match(page(`/agile/${key}/`), /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(page("/agile/result/"), /<meta name="robots"/);
  const sitemap = fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8");
  assert.match(sitemap, /https:\/\/www\.cattell\.com\/agile\/</);
  assert.match(sitemap, /https:\/\/www\.cattell\.com\/agile\/result\/</);
  assert.doesNotMatch(sitemap, /\/agile\/phase\//);
});

// A very small pretend browser: just enough for agile.js.
function run(url) {
  const html = page(new URL(url, "https://www.cattell.com").pathname);
  const src = /<script src="(\/js\/agile\.[^"]+\.js)"/.exec(html)[1];
  const make = (tag) => {
    const node = { tagName: tag, children: [], hidden: false, className: "", textContent: "", classList: { add() {}, remove() {} } };
    node.append = (...kids) => { for (const k of kids) node.children.push(typeof k === "string" ? { textContent: k, children: [] } : k); };
    return node;
  };
  const text = (n) => (n.textContent || "") + n.children.map(text).join("");
  const box = make("div");
  box.hidden = true;
  const noAnswers = make("p");
  const document = {
    title: "Your suggested approach",
    createElement: make,
    querySelector: (s) => ({ ".agile-suggestion": box, ".agile-no-answers": noAnswers })[s] || null,
  };
  vm.runInNewContext(fs.readFileSync(path.join(OUT, src), "utf8"), { document, location: new URL(url, "https://www.cattell.com"), URLSearchParams });
  const find = (n, cls) => (n.className === cls ? n : n.children.map((c) => find(c, cls)).find(Boolean));
  const name = find(box, "agile-panel-name");
  return { shown: !box.hidden, text: text(box), name: name && name.textContent, noAnswersHidden: noAnswers.hidden };
}
// Answers as an object; a list means several answers to one question.
const qs = (answers) => new URLSearchParams(Object.entries(answers).flatMap(([k, v]) => [v].flat().map((x) => [k, x])));
const suggestion = (answers) => {
  const r = run(`/agile/result/?${qs(answers)}`);
  assert.ok(r.shown && r.noAnswersHidden);
  return r.name;
};

const BASE = { phase: "beta", work: "planned", certainty: "some", teams: "1", priorities: "weeks", organisation: "nothing", experience: "some", current: "partly", people: "dedicated", code: "some" };

test("agile: the result page suggests a sensible approach", () => {
  assert.equal(suggestion(BASE), "Scrum with Kanban practices");
  assert.equal(suggestion({ ...BASE, phase: "live", work: "reactive", priorities: "weekly", people: "shared" }), "Kanban");
  assert.equal(suggestion({ ...BASE, phase: "live", work: ["planned", "reactive"], people: "mostly" }), "Scrum with Kanban practices");
  assert.equal(suggestion({ ...BASE, phase: "discovery", work: "learning", certainty: "little" }), "Lean UX (build, measure, learn)");
  assert.equal(suggestion({ ...BASE, phase: "none", certainty: "known", priorities: "rarely", organisation: "gates" }), "A plan-driven (waterfall) approach");
  for (const teams of ["2-3", "4-8", "9+"]) assert.equal(suggestion({ ...BASE, teams }), "Reduce the links between teams (descaling)", teams);
});

test("agile: waterfall only when the work is known; SAFe and PRINCE2 Agile are never suggested", () => {
  for (const certainty of ["some", "little"]) {
    for (const priorities of ["rarely", "weeks", "weekly"]) {
      for (const organisation of ["nothing", "gates", "programme"]) {
        const r = run(`/agile/result/?${qs({ ...BASE, phase: "none", certainty, priorities, organisation })}`);
        assert.notEqual(r.name, "A plan-driven (waterfall) approach");
      }
    }
  }
  for (const teams of ["1", "2-3", "4-8", "9+"]) {
    for (const organisation of ["nothing", "gates", "programme"]) {
      const r = run(`/agile/result/?${qs({ ...BASE, teams, organisation })}`);
      assert.doesNotMatch(r.name, /SAFe/);
      assert.doesNotMatch(r.text, /PRINCE2/);
    }
  }
  assert.doesNotMatch(page("/agile/result/"), /PRINCE2/);
  assert.match(page("/agile/result/"), /<h3 id="approach-safe-name">SAFe/, "SAFe is still described");
});

test("agile: the result adds notes for code, stage gates, programme frameworks and approaches that already work", () => {
  const r = run(`/agile/result/?${qs({ ...BASE, organisation: "gates", current: "works", code: "lots" })}`);
  assert.match(r.text, /Extreme Programming \(XP\) practices: /);
  assert.match(r.text, /AgilePM: /);
  assert.match(r.text, /Keep what works: /);
  assert.match(r.text, /Why this fits/);
  assert.match(r.text, /Your answers/);
  assert.match(run(`/agile/result/?${qs({ ...BASE, organisation: "programme" })}`).text, /Working inside a programme framework: /);
  const none = run(`/agile/result/?${qs({ ...BASE, code: "little" })}`);
  assert.doesNotMatch(none.text, /Extreme Programming|AgilePM|Keep what works|programme framework/);
  assert.doesNotMatch(page("/agile/result/"), /approach-keep|approach-programme/, "notes are not in the list of approaches");
});

test("agile: question 1 works without knowing the GOV.UK phases", () => {
  const html = page("/agile/phase/");
  assert.match(html, /<h1 class="agile-question">What stage is the work at\?<\/h1>/);
  assert.match(html, /value="unsure"[^>]*> I do not know</);
  assert.match(html, /value="none"[^>]*> Something else</);
  const answers = { ...BASE, work: "reactive", priorities: "weekly", people: "shared" };
  assert.equal(suggestion({ ...answers, phase: "unsure" }), "Kanban");
  assert.equal(suggestion({ ...answers, phase: "unsure" }), suggestion({ ...answers, phase: "none" }), "'I do not know' counts the same as 'Something else'");
  assert.match(run(`/agile/result/?${qs({ ...answers, phase: "unsure" })}`).text, /What stage is the work at\?I do not know/);
});

test("agile: questions 1 and 2 take several answers, and the others take one", () => {
  for (const key of ["phase", "work"]) {
    const html = page(`/agile/${key}/`);
    assert.match(html, /Select all that apply\./, key);
    assert.doesNotMatch(html, /type="radio"/, key);
    assert.match(html, /type="checkbox"/, key);
  }
  assert.match(page("/agile/phase/"), /<p class="agile-or">or<\/p>[\s\S]*value="unsure" data-exclusive/);
  for (const key of ["certainty", "teams", "code"]) assert.doesNotMatch(page(`/agile/${key}/`), /type="checkbox"/, key);
});

test("agile: several answers are averaged, add a note about mixed work, and are all listed", () => {
  const mixed = { ...BASE, phase: ["discovery", "alpha"], work: ["planned", "reactive", "learning"], certainty: "little" };
  const r = run(`/agile/result/?${qs(mixed)}`);
  assert.match(r.text, /Mixed work: Your work is a mix\./);
  assert.match(r.text, /What stage is the work at\?Finding out what the problem is and who has it \(discovery\)Testing ideas with prototypes \(alpha\)/);
  assert.doesNotMatch(run(`/agile/result/?${qs(BASE)}`).text, /Mixed work/);
  // Ticking every phase counts the same as one question, not four.
  assert.equal(suggestion({ ...BASE, phase: ["discovery", "alpha", "beta", "live"] }), "Scrum with Kanban practices");
  // Only the first answer counts on a single-answer question; "I do not know" stands alone.
  assert.match(run(`/agile/result/?${qs({ ...BASE, teams: ["1", "9+"] })}`).name, /Scrum with Kanban/);
  assert.doesNotMatch(run(`/agile/result/?${qs({ ...BASE, phase: ["beta", "unsure"] })}`).text, /Mixed work|Building the real service/);
});

test("agile: with no answers, or made-up answers, the result page shows only the list of approaches", () => {
  for (const url of ["/agile/result/", "/agile/result/?phase=nonsense&teams=%3Cscript%3E"]) {
    const r = run(url);
    assert.equal(r.shown, false, url);
    assert.equal(r.noAnswersHidden, false, url);
  }
});

test("agile: the about page has a flow chart with every question, and the start page links to it", () => {
  const html = page("/agile/about/");
  assert.match(html, /<h1>How the agile tool works<\/h1>/);
  assert.equal((html.match(/<p class="agile-flow-title">Question \d+: /g) || []).length, QUESTIONS.length);
  assert.match(html, /Nexus or LeSS \(light scaling\)/);
  assert.match(page("/agile/"), /href="\/agile\/about\/"/);
});
