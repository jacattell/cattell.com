import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync('public/govwifi/index.html', 'utf8');
const sections = [...page.matchAll(/<section [^>]*id="(area-\d+)"[^>]*>([\s\S]*?)<\/section>/g)];

test('GovWifi has a linked directory even without scripts', () => {
  assert.equal(sections.length, 13);
  const names = [];
  for (const [, id, body] of sections) {
    assert.ok(page.includes('href="#' + id + '"'));
    const rows = [...body.matchAll(/<li>(.*?)<\/li>/g)].map(m => m[1]);
    assert.ok(rows.length > 0);
    for (const row of rows) {
      assert.match(row, /^<a href="https:\/\/[^"]+">[^<]+<\/a>(?: (?:&amp;|&) <a href="https:\/\/[^"]+">[^<]+<\/a>)?$/);
      for (const [, href] of row.matchAll(/href="([^"]+)"/g)) {
        assert.ok(new URL(href).hostname.includes('.'), href);
      }
      names.push(row.replace(/<[^>]+>/g, ''));
    }
    if (!body.includes('Other organisations')) {
      const area = body.match(/<h3>(.*?)<\/h3>/)[1];
      assert.ok(page.includes('aria-label="' + area + ' (' + rows.length + ')"'), area);
    }
  }
  assert.equal(new Set(names).size, names.length);
  assert.ok(names.includes('Stockport Metropolitan Borough Council'));
  assert.ok(page.includes('<a href="https://www.stockport.gov.uk/">Stockport Metropolitan Borough Council</a>'));
  assert.ok(!names.includes('Automated Test 2'));
});

test('GovWifi links the directory, visitor evidence and local search', () => {
  assert.match(page, /www\.wifi\.service\.gov\.uk\/organisations-using-govwifi\//);
  assert.match(page, /www\.devon\.gov\.uk\/help\/visiting-county-hall\//);
  assert.match(page, /src="\/js\/govwifi\.[^"]+\.js"/);
  assert.match(page, /href="\/css\/govwifi\.[^"]+\.css"/);
});
