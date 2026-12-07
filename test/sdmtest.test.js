// Checks the "Senior delivery manager test" (/senior-delivery-manager-test/) in the built
// site (npm test builds it first). The result is worked out in the browser, so this runs
// the built sdmtest.js against a tiny pretend page. No packages.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const OUT = "public";
const page = (url) => fs.readFileSync(path.join(OUT, url, "index.html"), "utf8");

test("sdm test: one form with 33 questions, each with 'I do not know', sent to the result page", () => {
  const html = page("/senior-delivery-manager-test/");
  assert.match(html, /<form class="site-form sdm-test" method="get" action="\/senior-delivery-manager-test\/result\/">/);
  assert.equal((html.match(/<fieldset/g) || []).length, 33);
  assert.equal((html.match(/value="x"> I do not know/g) || []).length, 33);
  assert.equal((html.match(/<h2 id="module-/g) || []).length, 11);
  assert.match(page("/senior-delivery-manager/"), /href="\/senior-delivery-manager-test\/"/, "the curriculum links to the test");
});

test("sdm test: pages can be found by search engines and are in the sitemap", () => {
  const sitemap = fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8");
  for (const url of ["/senior-delivery-manager/", "/senior-delivery-manager/about/", "/senior-delivery-manager-test/", "/senior-delivery-manager-test/about/", "/senior-delivery-manager-test/result/"]) {
    assert.doesNotMatch(page(url), /<meta name="robots"/, url);
    assert.match(sitemap, new RegExp(`https://www\\.cattell\\.com${url}<`), url);
  }
});

function run(query) {
  const html = page("/senior-delivery-manager-test/result/");
  const src = /<script src="(\/js\/sdmtest\.[^"]+\.js)"/.exec(html)[1];
  const make = (tag) => {
    const node = { tagName: tag, children: [], hidden: false, className: "", textContent: "" };
    node.append = (...kids) => { for (const k of kids) node.children.push(typeof k === "string" ? { textContent: k, children: [] } : k); };
    return node;
  };
  const text = (n) => (n.textContent || "") + n.children.map(text).join("");
  const box = make("div");
  box.hidden = true;
  const none = make("p");
  const document = { createElement: make, querySelector: (s) => ({ ".sdm-plan": box, ".sdm-no-answers": none })[s] || null };
  vm.runInNewContext(fs.readFileSync(path.join(OUT, src), "utf8"), { document, location: new URL(`https://www.cattell.com/senior-delivery-manager-test/result/${query}`), URLSearchParams });
  const all = (n, tag) => [...(n.tagName === tag ? [n] : []), ...n.children.flatMap((c) => all(c, tag))];
  return { shown: !box.hidden && none.hidden, text: text(box), order: all(box, "h3").map((h) => h.textContent), hrefs: all(box, "a").map((a) => a.href) };
}

// All the right answers, read from the data file (one "key: x1" line, then its "answer:" line).
const right = () => Object.fromEntries([...fs.readFileSync("data/sdmtest.yaml", "utf8").matchAll(/- key: (\w\d)\n[\s\S]*?answer: (\w)/g)].map((m) => [m[1], m[2]]));

test("sdm test: no answers, no plan", () => {
  assert.equal(run("").shown, false);
});

test("sdm test: every right answer exists, and each module mixes up where the right answer is", () => {
  const answers = right();
  assert.equal(Object.keys(answers).length, 33);
  const html = page("/senior-delivery-manager-test/");
  for (const [k, v] of Object.entries(answers)) assert.match(html, new RegExp(`id="${k}-${v}"`), k);
  assert.ok(new Set(Object.values(answers)).size === 4);
});

test("sdm test: weakest modules first, ties broken by senior level, all-right modules listed separately", () => {
  const answers = right();
  const qs = (a) => `?${new URLSearchParams(a)}`;
  const perfect = run(qs(answers));
  assert.ok(perfect.shown);
  assert.match(perfect.text, /33 out of 33/);
  assert.deepEqual(perfect.order, []);
  assert.match(perfect.text, /You know these well/);

  // Get planning wrong twice and commercial wrong twice: planning (Expert) comes first.
  const some = { ...answers, p1: "x", p2: "x", k1: "x", k2: "x", e1: "x" };
  const r = run(qs(some));
  assert.match(r.text, /28 out of 33/);
  assert.deepEqual(r.order, ["Planning", "Commercial management", "Leadership, change and community"]);
  assert.match(r.text, /Study this first: 1 out of 3 right/);
  assert.match(r.text, /Review this: 2 out of 3 right/);
  assert.match(r.text, /Right answer: 4 weeks/);
  assert.ok(r.hrefs.includes("/senior-delivery-manager/#module-3-planning-days-5-to-6"));

  // Skipping questions counts as "I do not know".
  const skipped = run("?s1=c");
  assert.match(skipped.text, /1 out of 33/);
  assert.equal(skipped.order.length, 11);
  assert.equal(skipped.order[0], "Agile and Lean practices", "0 right, Expert level, earliest in the curriculum");
});

test("sdm test: every module links to a real heading in the curriculum", () => {
  const curriculum = page("/senior-delivery-manager/");
  const r = run("?s1=x");
  for (const href of r.hrefs.filter((h) => h.startsWith("/senior-delivery-manager/#"))) assert.match(curriculum, new RegExp(`id="${href.split("#")[1]}"`), href);
});

test("sdm test: the start page has a social media preview picture", () => {
  const html = page("/senior-delivery-manager-test/");
  const url = /<meta property="og:image" content="https:\/\/www\.cattell\.com(\/assets\/img\/[^"]+\.jpg)">/.exec(html)?.[1];
  assert.ok(url, "og:image is a full address on this site");
  assert.ok(fs.existsSync(path.join(OUT, url)), url);
  assert.match(html, /<meta property="og:image:alt" content="[^"]+">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<meta property="og:title" content="Senior delivery manager knowledge test">/);
});

test("sdm test: the about page explains the test, has no test script, and the start page links to it", () => {
  const html = page("/senior-delivery-manager-test/about/");
  assert.match(html, /<h1>How the senior delivery manager test works<\/h1>/);
  assert.doesNotMatch(html, /\/js\/sdmtest\./, "no test script on the about page");
  assert.match(page("/senior-delivery-manager-test/"), /href="\/senior-delivery-manager-test\/about\/"/);
});
