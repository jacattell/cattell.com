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
const QUESTIONS = ["phase", "work", "teams", "priorities", "governance", "experience", "people", "code"];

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
    assert.ok((html.match(/type="radio"/g) || []).length >= 3, key);
  });
  assert.match(page("/agile/result/"), /<h2 id="all-approaches">All the approaches<\/h2>/);
});

test("agile: question pages stay out of search results and the sitemap; the start page doesn't", () => {
  for (const key of QUESTIONS) assert.match(page(`/agile/${key}/`), /<meta name="robots" content="noindex, nofollow">/);
  const sitemap = fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8");
  assert.match(sitemap, /https:\/\/www\.cattell\.com\/agile\/</);
  assert.doesNotMatch(sitemap, /\/agile\/(phase|result)\//);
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
    title: "Your suggested agile approach",
    createElement: make,
    querySelector: (s) => ({ ".agile-suggestion": box, ".agile-no-answers": noAnswers })[s] || null,
  };
  vm.runInNewContext(fs.readFileSync(path.join(OUT, src), "utf8"), { document, location: new URL(url, "https://www.cattell.com"), URLSearchParams });
  const find = (n, cls) => (n.className === cls ? n : n.children.map((c) => find(c, cls)).find(Boolean));
  const name = find(box, "agile-panel-name");
  return { shown: !box.hidden, text: text(box), name: name && name.textContent, noAnswersHidden: noAnswers.hidden };
}
const suggestion = (answers) => {
  const r = run(`/agile/result/?${new URLSearchParams(answers)}`);
  assert.ok(r.shown && r.noAnswersHidden);
  return r.name;
};

test("agile: the result page suggests a sensible approach", () => {
  const base = { governance: "standard", experience: "some", code: "some" };
  assert.equal(suggestion({ ...base, phase: "beta", work: "planned", teams: "1", priorities: "weeks", people: "dedicated" }), "Scrum");
  assert.equal(suggestion({ ...base, phase: "live", work: "reactive", teams: "1", priorities: "weekly", people: "shared" }), "Kanban");
  assert.equal(suggestion({ ...base, phase: "live", work: "mix", teams: "1", priorities: "weeks", people: "mostly" }), "Scrumban");
  assert.equal(suggestion({ ...base, phase: "discovery", work: "learning", teams: "1", priorities: "weeks", people: "dedicated" }), "Lean UX (build, measure, learn)");
  assert.equal(suggestion({ ...base, phase: "beta", work: "planned", teams: "4-8", priorities: "weeks", people: "dedicated" }), "LeSS (Large-Scale Scrum)");
  assert.equal(suggestion({ ...base, phase: "beta", work: "planned", teams: "9+", priorities: "weeks", people: "dedicated" }), "SAFe (Scaled Agile Framework)");
});

test("agile: the result adds XP for code-heavy teams and governance help for stage gates, and lists answers to change", () => {
  const r = run("/agile/result/?phase=beta&work=planned&teams=1&priorities=weeks&governance=gates&experience=new&people=dedicated&code=lots");
  assert.match(r.text, /Extreme Programming \(XP\) practices: /);
  assert.match(r.text, /PRINCE2 Agile or AgilePM: /);
  assert.match(r.text, /Why this fits/);
  assert.match(r.text, /Your answers/);
  const none = run("/agile/result/?phase=discovery&work=learning&teams=1&priorities=weeks&governance=standard&experience=some&people=dedicated&code=little");
  assert.doesNotMatch(none.text, /Extreme Programming|PRINCE2/);
});

test("agile: question 1 works without knowing the GOV.UK phases", () => {
  const html = page("/agile/phase/");
  assert.match(html, /<h1 class="agile-question">What stage is the work at\?<\/h1>/);
  assert.match(html, /value="unsure"[^>]*> I do not know</);
  assert.match(html, /value="none"[^>]*> Something else</);
  const answers = { work: "reactive", teams: "1", priorities: "weekly", governance: "unsure", experience: "some", people: "shared", code: "some" };
  assert.equal(suggestion({ phase: "unsure", ...answers }), "Kanban");
  assert.equal(suggestion({ phase: "unsure", ...answers }), suggestion({ phase: "none", ...answers }), "'I do not know' counts the same as 'Something else'");
  assert.match(run(`/agile/result/?${new URLSearchParams({ phase: "unsure", ...answers })}`).text, /What stage is the work at\?I do not know/);
});

test("agile: with no answers, or made-up answers, the result page shows only the list of approaches", () => {
  for (const url of ["/agile/result/", "/agile/result/?phase=nonsense&teams=%3Cscript%3E"]) {
    const r = run(url);
    assert.equal(r.shown, false, url);
    assert.equal(r.noAnswersHidden, false, url);
  }
});
