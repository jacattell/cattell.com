import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";












test("the archive combines cross-posts and keeps different posts apart", async () => {
  const { groupPosts } = await import("../scripts/lib/archive.js");
  const p = (platform, id, date, text, extra = {}) => ({ platform, id, url: `https://${platform}.example/${id}`, date, text, reply: null, images: [], link: null, quote: null, ...extra });
  const items = groupPosts([
    p("bluesky", "b1", "2026-01-01T10:00:00Z", "Cracking day with @imhuyorks.bsky.social in #Leeds today"),
    p("mastodon", "m1", "2026-01-01T10:03:00Z", "Cracking day with Imran Hussain in #Leeds today, so much done"),
    p("mastodon", "m2", "2026-01-01T10:05:00Z", "Something completely different about trains and timetables"),
    p("bluesky", "b2", "2026-01-01T12:00:00Z", "Cracking day with @imhuyorks.bsky.social in #Leeds today"),
  ]);
  assert.equal(items.length, 3);
  const leeds = items.find((i) => i.on.length === 2);
  assert.deepEqual(leeds.on.map((o) => o.platform), ["bluesky", "mastodon"]);
  assert.match(leeds.text, /so much done/, "uses the longest version");
});

test("the Mastodon importer keeps only public posts, and removes ones that stopped being public", () => {
  const posts = JSON.parse(fs.readFileSync("archive-data/mastodon.json", "utf8"));
  const source = fs.readFileSync("scripts/archive/fetch-mastodon.js", "utf8");
  assert.match(source, /if \(!archivable\(s\)\) \{ notPublic\.add\(s\.id\); continue; \}/);
  assert.match(source, /savePosts\("mastodon", posts, notPublic\)/);
  assert.ok(posts.length > 0);
});

test("the archive finds YouTube videos but not channels or playlists", async () => {
  const { youtubeVideos } = await import("../scripts/lib/archive.js");
  const v = youtubeVideos(
    "Watch https://youtube.com/shorts/4s3zwIW8IXs and https://youtu.be/hHxgruAozjo?si=abc",
    "Also https://www.youtube.com/watch?v=gm0b_ijaYMQ&t=10 and again https://youtu.be/hHxgruAozjo",
    "My channel https://youtube.com/@jacattell and https://youtube.com/playlist?list=PL123"
  );
  assert.deepEqual(v, [
    { id: "4s3zwIW8IXs", short: true },
    { id: "hHxgruAozjo", short: false },
    { id: "gm0b_ijaYMQ", short: false },
  ]);
});


test("the archive shows every different image from a cross-post, once", async () => {
  const { mergeImages } = await import("../scripts/lib/archive.js");
  const post = (images) => ({ images });
  const img = (alt, url = alt) => ({ url, alt });
  // Different images on each platform: all are kept
  assert.equal(mergeImages([post([img("Blue skies and grass"), img("Selfie on the grass")]), post([img("James and Mary pose for a selfie with a book")])]).length, 3);
  // Same image, worded slightly differently: kept once
  assert.equal(mergeImages([post([img("Selfie of me with a lovely white horse")]), post([img("Selfie of me with a beautiful white horse")])]).length, 1);
  // No descriptions, same places in the post: kept once each
  assert.equal(mergeImages([post([img("", "b1"), img("", "b2")]), post([img("", "m1"), img("", "m2")])]).length, 2);
  // An image on one platform and the same thing as a video on the other: kept once
  assert.equal(mergeImages([post([img("People sit round a table in a meeting room")]), post([{ url: "v.mp4", alt: "People sit round a table in a meeting room", video: true }])]).length, 1);
  assert.equal(mergeImages([post([img("", "snow.jpg")]), post([{ url: "snow.mp4", alt: "", video: true }])]).length, 1);
  // The same video, described on only one platform: kept once, using the described copy
  const dalek = mergeImages([post([{ url: null, alt: "Video", video: true }]), post([{ url: "dalek.mp4", alt: "A dancing Dalek", video: true }])]);
  assert.deepEqual(dalek, [{ url: "dalek.mp4", alt: "A dancing Dalek", video: true }]);
  // One video each: kept once
  assert.equal(mergeImages([post([{ url: null, alt: "Video", video: true }]), post([{ url: "v.mp4", alt: "", video: true }])]).length, 1);
});

test("the archive uses its own copies of images where it has them", async () => {
  const { groupPosts } = await import("../scripts/lib/archive.js");
  const post = { platform: "bluesky", id: "1", url: "https://bsky.app/x", date: "2026-01-01T10:00:00Z", text: "Photo", reply: null, link: null, quote: null,
    images: [{ url: "https://cdn.bsky.app/img/feed_fullsize/plain/a/b", alt: "Saved" }, { url: "https://cdn.bsky.app/img/feed_fullsize/plain/a/c", alt: "Not saved" }] };
  const media = { "https://cdn.bsky.app/img/feed_fullsize/plain/a/b": { file: "/assets/archive/b.webp", thumb: "/assets/archive/b-thumb.webp" } };
  const [item] = groupPosts([post], media);
  assert.equal(item.images[0].url, "/assets/archive/b.webp");
  assert.equal(item.images[0].thumb, "/assets/archive/b-thumb.webp");
  assert.equal(item.images[1].thumb, "https://cdn.bsky.app/img/feed_thumbnail/plain/a/c", "falls back to the platform");
});














/** A pretend Cloudflare KV store that records expiry times. */
function fakeKV() {
  const store = new Map();
  return {
    store,
    async put(key, value, opts = {}) { store.set(key, { value, opts }); },
    async get(key, type) { const v = store.get(key)?.value; return v === undefined ? null : type === "json" ? JSON.parse(v) : v; },
    async list({ prefix, limit = 1000, cursor }) {
      const keys = [...store.keys()].filter((k) => k.startsWith(prefix)).sort();
      const start = cursor ? Number(cursor) : 0;
      const page = keys.slice(start, start + limit);
      return { keys: page.map((name) => ({ name, metadata: store.get(name).opts.metadata, expiration: 2000000000 })), list_complete: start + limit >= keys.length, cursor: String(start + limit) };
    },
  };
}










test("X archive import: own tweets and replies, without retweets, with real links", async () => {
  const { fromTweet } = await import("../scripts/archive/import-x.js");
  const base = { id_str: "1200000000000000000", created_at: "Sat Nov 30 12:00:00 +0000 2019", entities: { urls: [] } };
  assert.equal(fromTweet({ ...base, full_text: "RT @someone: their words" }), null, "retweets are left out");

  const post = fromTweet({
    ...base,
    full_text: "Q&amp;A at https://t.co/abc &lt;3 https://t.co/pic",
    entities: { urls: [{ url: "https://t.co/abc", expanded_url: "https://www.cattell.com/" }] },
    extended_entities: { media: [{ url: "https://t.co/pic", type: "photo", media_url_https: "https://pbs.twimg.com/media/X.jpg" }] },
  });
  assert.equal(post.text, "Q&A at https://www.cattell.com/ <3");
  assert.deepEqual(post.images, [{ url: "https://pbs.twimg.com/media/X.jpg", alt: "" }]);
  assert.equal(post.url, "https://x.com/jaCattell/status/1200000000000000000");
  assert.equal(post.date, new Date(Number(1200000000000000000n >> 22n) + 1288834974657).toISOString(), "the date comes from the tweet ID");

  const reply = fromTweet({ ...base, full_text: "@a @b Thanks!", in_reply_to_status_id_str: "5", in_reply_to_screen_name: "a", in_reply_to_user_id_str: "9" });
  assert.equal(reply.text, "Thanks!");
  assert.deepEqual(reply.reply, { url: "https://x.com/a/status/5", self: false });
  const thread = fromTweet({ ...base, full_text: "@jaCattell And another thing", in_reply_to_status_id_str: "5", in_reply_to_screen_name: "jaCattell", in_reply_to_user_id_str: "118012929" });
  assert.equal(thread.reply.self, true);

  const quote = fromTweet({ ...base, full_text: "So true https://t.co/q", entities: { urls: [{ url: "https://t.co/q", expanded_url: "https://twitter.com/other/status/42" }] } });
  assert.equal(quote.text, "So true");
  assert.equal(quote.quote, "https://twitter.com/other/status/42");

  // An old tweet whose date in the archive is wrong (1997): the date comes from its ID.
  const old = fromTweet({ id_str: "146331678426660865", created_at: "Tue Sep 02 22:03:52 +0000 1997", full_text: "Apps are 10p", entities: { urls: [] } });
  assert.equal(old.date.slice(0, 7), "2011-12");
});

test("the archive splits busy years into pages, and images X no longer has are marked", async () => {
  const { groupPosts } = await import("../scripts/lib/archive.js");
  const [item] = groupPosts([{ platform: "x", id: "1", url: "https://x.com/jaCattell/status/1", date: "2012-01-01T00:00:00Z", text: "Hi", reply: null, images: [{ url: "https://pbs.twimg.com/media/gone.jpg", alt: "" }], link: null, quote: null }], { "https://pbs.twimg.com/media/gone.jpg": { unavailable: true } });
  assert.deepEqual([item.images[0].url, item.images[0].thumb, item.images[0].alt], [null, null, "no longer available"]);

  const page1 = fs.readFileSync("public/archive/2012/index.html", "utf8");
  assert.equal((page1.match(/<article class="post">/g) || []).length, 200);
  assert.match(page1, /<a class="pager-newer" href="\/archive\/2012\/page-2\/" rel="next"><span class="pager-label">Older posts<\/span>/);
  const page2 = fs.readFileSync("public/archive/2012/page-2/index.html", "utf8");
  assert.match(page2, /<a class="pager-older" href="\/archive\/2012\/" rel="prev"><span class="pager-label">Newer posts<\/span>/);
});

test("the archive shows a cross-post's images once when one copy is from X", async () => {
  const { mergeImages } = await import("../scripts/lib/archive.js");
  const bsky = { platform: "bluesky", images: [{ url: "b1", alt: "A map of Manchester" }, { url: "b2", alt: "A venue" }] };
  const x = { platform: "x", images: [{ url: "x1", alt: "" }, { url: "x2", alt: "" }] };
  assert.deepEqual(mergeImages([x, bsky]).map((i) => i.url), ["b1", "b2"], "the described copies are kept");
  assert.deepEqual(mergeImages([bsky, x]).map((i) => i.url), ["b1", "b2"]);
  const more = { platform: "x", images: [...x.images, { url: "x3", alt: "" }] };
  assert.deepEqual(mergeImages([bsky, more]).map((i) => i.url), ["b1", "b2", "x3"], "an extra image on X is added");
});

test("LinkedIn import: reads the export's posts, line breaks and photos", async () => {
  const { parseCsv, cleanText, richMediaTime, fromExport, postAddress } = await import("../scripts/archive/import-linkedin.js");
  const shares = parseCsv('Date,ShareLink,ShareCommentary,SharedUrl,MediaUrl,Visibility\n2026-11-11 23:45:38,https://www.linkedin.com/feed/update/urn%3Ali%3Ashare%3A123,"First line. ""\n""""\n""Say ""hi"", please","","",MEMBER_NETWORK\n2025-01-02 09:00:00,https://www.linkedin.com/feed/update/urn%3Ali%3AugcPost%3A456,"",https://example.com/,"",MEMBER_NETWORK\n');
  assert.equal(shares.length, 2);
  assert.equal(cleanText(shares[0].ShareCommentary), 'First line.\n\nSay "hi", please');
  assert.deepEqual(postAddress(shares[0].ShareLink), { urn: "urn:li:share:123", id: "123", url: "https://www.linkedin.com/feed/update/urn:li:share:123/" });
  assert.equal(richMediaTime("You uploaded a feed photo on November 6, 2026 at 9:05 PM (GMT)"), "2026-11-06T21:05");
  assert.equal(richMediaTime("You uploaded a feed photo on March 1, 2025 at 12:30 AM (GMT)"), "2025-03-01T00:30");

  const media = parseCsv([
    "Date/Time,Media Description,Media Link",
    '"You uploaded a feed photo on November 11, 2026 at 11:44 PM (GMT)",-,https://dms.licdn.com/photo1',
    '"You uploaded a profile photo on November 11, 2026 at 11:45 PM (GMT)",-,https://dms.licdn.com/me',
    '"You uploaded a feed photo on January 2, 2025 at 9:00 AM (GMT)",-,https://dms.licdn.com/photo2',
    '"You uploaded a video on January 2, 2025 at 9:00 AM (GMT)",-,https://dms.licdn.com/playlist/vid/abc',
  ].join("\n"));
  const [first, second] = fromExport(shares, media);
  assert.equal(first.date, "2026-11-11T23:45:38.000Z");
  assert.deepEqual(first.images, [{ url: "https://dms.licdn.com/photo1", alt: "" }], "profile photos are not post photos");
  assert.deepEqual(second.images, [{ url: "https://dms.licdn.com/photo2", alt: "" }, { url: null, alt: "Video", video: true }]);
  assert.deepEqual(second.link, { url: "https://example.com/", title: null });
});

test("LinkedIn import only keeps posts anyone can see", () => {
  const source = fs.readFileSync("scripts/archive/import-linkedin.js", "utf8");
  assert.match(source, /groupPost/);
  assert.match(source, /signup\|authwall\|login/);
  if (fs.existsSync("archive-data/linkedin.json")) {
    const posts = JSON.parse(fs.readFileSync("archive-data/linkedin.json", "utf8"));
    assert.ok(posts.every((p) => !p.url.includes("groupPost")), "no group posts");
  }
});




test("forms stop reading a request that is too big", async () => {
  const { readBytes, readText, readForm } = await import("../workers/shared/body.js");
  // A body that never ends: reading must stop at the limit, not run out of memory.
  let sent = 0;
  let cancelled = false;
  const endless = () => new ReadableStream({
    pull(c) { sent += 16_384; c.enqueue(new Uint8Array(16_384).fill(97)); },
    cancel() { cancelled = true; },
  });
  const post = (body, headers = {}) => new Request("https://api.cattell.com/form", { method: "POST", headers, body, duplex: "half" });
  assert.equal(await readBytes(post(endless()), 64 * 1024), null);
  assert.ok(sent <= 64 * 1024 + 5 * 16_384, `stopped early (read ${sent} bytes)`);
  assert.ok(cancelled, "the rest of the upload is abandoned");
  // A request that says up front it is too big isn't read at all.
  const declared = post(endless(), { "Content-Length": "999999" });
  assert.equal(await readText(declared, 1000), null);
  assert.equal(declared.bodyUsed, false);
  // Ordinary requests read as before, including non-English text.
  assert.equal(await readText(post("héllo ✓"), 100), "héllo ✓");
  assert.equal(await readText(post("x".repeat(100)), 100), "x".repeat(100));
  assert.equal(await readText(post("x".repeat(101)), 100), null);
  assert.equal(await readText(new Request("https://api.cattell.com/form", { method: "POST" }), 100), "");
  const form = await readForm(post(new URLSearchParams({ form: "contact", message: "héllo ✓" })), 1000);
  assert.deepEqual(Object.fromEntries(form), { form: "contact", message: "héllo ✓" });
  const multi = new FormData();
  multi.set("message", "from a multipart form");
  assert.equal((await readForm(post(multi), 2000)).get("message"), "from a multipart form");

  // The forms use it.
  const { handleForm } = await import("../workers/public/src/forms.js");
  const bigForm = await handleForm(post(endless(), { "Content-Type": "application/x-www-form-urlencoded", "CF-Connecting-IP": "198.51.100.78" }), {});
  assert.match(await bigForm.text(), /too long to send/);
});




test("archive privacy: only public Mastodon posts, and protected X archives are refused", async () => {
  const { mastodonArchivable } = await import("../scripts/archive/common.js");
  for (const [visibility, ok] of [["public", true], ["unlisted", false], ["private", false], ["direct", false], [undefined, false]]) {
    assert.equal(mastodonArchivable({ visibility }), ok, String(visibility));
  }
  const { wasProtected } = await import("../scripts/archive/import-x.js");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "x-"));
  assert.equal(wasProtected(dir), false, "no history file: never protected");
  fs.writeFileSync(path.join(dir, "protected-history.js"), 'window.YTD.protected_history.part0 = []');
  assert.equal(wasProtected(dir), false);
  fs.writeFileSync(path.join(dir, "protected-history.js"), 'window.YTD.protected_history.part0 = [{"protectedHistory":{"protectedAt":"2015-01-01T00:00:00.000Z","action":"Protect"}}]');
  assert.equal(wasProtected(dir), true);
  fs.rmSync(dir, { recursive: true, force: true });
});
