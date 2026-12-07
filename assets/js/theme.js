// The "Dark mode" button. Without JavaScript the site follows the device's setting.
(() => {
  const button = document.querySelector(".theme-toggle");
  if (!button) return;
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : media.matches);
  const show = () => button.setAttribute("aria-pressed", String(isDark()));
  button.hidden = false;
  show();
  button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    show();
  });
  media.addEventListener("change", show);

  // "Share this page": uses the device's share menu if there is one, otherwise copies the link.
  const share = document.querySelector(".share-button");
  if (share) {
    const status = document.querySelector(".share-status");
    share.hidden = false;
    share.addEventListener("click", async () => {
      const data = { title: document.title, url: location.href };
      try {
        if (navigator.share) return await navigator.share(data);
        await navigator.clipboard.writeText(location.href);
        status.textContent = "Link copied.";
      } catch (e) {
        if (e && e.name === "AbortError") return;
        status.textContent = "Could not copy the link. You can copy it from the address bar.";
      }
    });
  }

  // "Copy" button on each code block. Without JavaScript the code can still be selected and copied by hand.
  const blocks = document.querySelectorAll("main pre");
  if (blocks.length && navigator.clipboard) {
    const svg = "http://www.w3.org/2000/svg";
    const icon = () => {
      const s = document.createElementNS(svg, "svg");
      s.setAttribute("viewBox", "0 0 24 24");
      s.setAttribute("width", "18");
      s.setAttribute("height", "18");
      s.setAttribute("aria-hidden", "true");
      s.setAttribute("focusable", "false");
      for (const [x, y] of [[8, 8], [3, 3]]) {
        const r = document.createElementNS(svg, "rect");
        for (const [k, v] of Object.entries({ x, y, width: 13, height: 13, rx: 1, fill: "none", stroke: "currentColor", "stroke-width": 2 })) r.setAttribute(k, v);
        s.append(r);
      }
      return s;
    };
    blocks.forEach((pre, i) => {
      const box = document.createElement("div");
      box.className = "code-block";
      pre.before(box);
      box.append(pre);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "copy-button";
      const label = document.createElement("span");
      label.textContent = "Copy";
      button.append(icon(), label);
      button.setAttribute("aria-label", blocks.length > 1 ? `Copy code ${i + 1}` : "Copy code");
      const status = document.createElement("span");
      status.className = "visually-hidden";
      status.setAttribute("role", "status");
      pre.before(button);
      box.append(status);
      let timer;
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(pre.textContent.trim());
          label.textContent = "Copied";
          status.textContent = "Code copied.";
        } catch (e) {
          label.textContent = "Copy";
          status.textContent = "Could not copy. Select the code and copy it by hand.";
        }
        clearTimeout(timer);
        timer = setTimeout(() => { label.textContent = "Copy"; status.textContent = ""; }, 3000);
      });
    });
  }
})();
