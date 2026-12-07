// The contact form encrypts messages in the browser with James's public PGP key.
// These tests run the same library (assets/js/vendor/openpgp.min.js) in Node.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { validateForm, isPgpMessage } from "../workers/public/src/forms.js";

const FINGERPRINT = "CF98255A33864726AC95781BED2110779F2BBB4A";
const LIBRARY = "assets/js/vendor/openpgp.min.js";
const read = (f) => fs.readFileSync(f, "utf8");

vm.runInThisContext(read(LIBRARY), { filename: LIBRARY });
const { openpgp } = globalThis;

test("encryption: the library is the version pinned for Dependabot", () => {
  const pinned = JSON.parse(read("vendor/openpgp/package.json")).dependencies.openpgp;
  assert.match(pinned, /^\d+\.\d+\.\d+$/, "an exact version");
  assert.ok(read(LIBRARY).startsWith(`/*! OpenPGP.js v${pinned} `), `run npm run vendor:openpgp to copy version ${pinned}`);
  const locked = JSON.parse(read("vendor/openpgp/package-lock.json")).packages["node_modules/openpgp"].version;
  assert.equal(locked, pinned);
});

test("encryption: the key on the contact form is James's key, the one in security.txt", async () => {
  const key = await openpgp.readKey({ armoredKey: read("assets/pgp/james-cattell.asc") });
  assert.equal(key.getFingerprint().toUpperCase(), FINGERPRINT);
  assert.equal(key.isPrivate(), false, "only the public key");
  assert.ok(await key.getEncryptionKey(), "it can encrypt");
  assert.match(read("static/.well-known/security.txt"), new RegExp(`by-fingerprint/${FINGERPRINT}$`, "m"));
});

test("encryption: an encrypted message passes the API's check, and can't be read without the private key", async () => {
  const encryptionKeys = await openpgp.readKey({ armoredKey: read("assets/pgp/james-cattell.asc") });
  for (const text of ["Hello", "Héllo ✓ 👋\nSecond line", "x".repeat(5000), "👋".repeat(2500)]) {
    const encrypted = await openpgp.encrypt({ message: await openpgp.createMessage({ text }), encryptionKeys });
    assert.ok(!encrypted.includes(text.slice(0, 20)), "the text is not visible");
    const sent = encrypted.replace(/\r?\n/g, "\r\n"); // browsers send new lines as CRLF
    const { values, error } = validateForm({ form: "contact", message: sent, email: "a@b.co" });
    assert.equal(error, undefined, `${text.length} characters`);
    assert.ok(isPgpMessage(values.message));
  }
});
