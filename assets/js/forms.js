// The contact and feedback forms.
// 1. Shows Cloudflare's "are you human" check (Turnstile), when a site key was set at
//    build time.
// 2. On the contact form, encrypts the message with James's public PGP key before it
//    leaves the browser, so only James can read it. The encryption library
//    (OpenPGP.js, about 130 KB) is only downloaded once someone starts writing.
//    The API refuses contact messages that are not encrypted.
(() => {
  const box = document.querySelector(".human-check");
  const key = box && box.dataset.sitekey;
  if (!key) return;
  window.onHumanCheckReady = () => {
    box.hidden = false;
    window.turnstile.render(box.querySelector(".human-check-box"), { sitekey: key, theme: "auto", language: "en-gb" });
  };
  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onHumanCheckReady";
  script.async = true;
  document.head.append(script);
})();

(() => {
  const form = document.querySelector("form[data-encrypt-script]");
  if (!form) return;
  const text = form.querySelector("#message");
  const problem = document.getElementById("encrypt-problem");
  const button = form.querySelector('button[type="submit"]');
  const buttonText = button.textContent;

  // The library and the key are both checked against the hashes in the page (SRI).
  let library;
  const loadLibrary = () => (library ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = form.dataset.encryptScript;
    s.integrity = form.dataset.encryptIntegrity;
    s.onload = () => (window.openpgp ? resolve(window.openpgp) : reject(new Error("not loaded")));
    s.onerror = () => { library = null; reject(new Error("not loaded")); };
    document.head.append(s);
  }));
  let key;
  const loadKey = () => (key ||= fetch(form.dataset.encryptKey, { integrity: form.dataset.encryptKeyIntegrity })
    .then((r) => { if (!r.ok) throw new Error("no key"); return r.text(); })
    .catch((err) => { key = null; throw err; }));
  const load = () => Promise.all([loadLibrary(), loadKey()]);
  text.addEventListener("focus", () => load().catch(() => {}), { once: true });

  // Puts the form back as it was (for example after pressing Back in the browser).
  const reset = () => {
    form.querySelector('input[name="message"]')?.remove();
    text.name = "message";
    button.disabled = false;
    button.textContent = buttonText;
  };
  window.addEventListener("pageshow", reset);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    problem.hidden = true;
    button.disabled = true;
    button.textContent = "Encrypting…";
    try {
      const [openpgp, armoredKey] = await load();
      const encryptionKeys = await openpgp.readKey({ armoredKey });
      const encrypted = await openpgp.encrypt({ message: await openpgp.createMessage({ text: text.value }), encryptionKeys });
      const field = document.createElement("input");
      field.type = "hidden";
      field.name = "message";
      field.value = encrypted;
      text.removeAttribute("name"); // so the unencrypted text is not sent
      form.append(field);
      button.textContent = "Sending…";
      form.submit();
    } catch {
      reset();
      problem.textContent = "Sorry, your message could not be encrypted, so it has not been sent. Please try again. If it still does not work, message me on Bluesky, Mastodon or LinkedIn instead.";
      problem.hidden = false;
    }
  });
})();
