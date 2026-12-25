// Small helpers shared by every page.
(function () {
  const S = window.SITE;

  // Builds an element. Text is always set as text, never as HTML.
  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k === "class") n.className = v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    n.append(...kids.flat().filter((c) => c != null && c !== false));
    return n;
  }

  const SVG = "http://www.w3.org/2000/svg";
  function scribble() {
    const s = document.createElementNS(SVG, "svg");
    s.setAttribute("viewBox", "0 0 32 32");
    s.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(SVG, "path");
    p.setAttribute("d", "M6 12 L15 4 L5 19 L22 5 L6 25 L27 9 L10 28 L28 15 L16 29 L27 22");
    p.setAttribute("pathLength", "100");
    s.append(p);
    return s;
  }

  // One row of answer-sheet bubbles backed by real radio buttons.
  function bubbles(box, name, options, value, onchange) {
    box.replaceChildren(...options.map(([id, label], i) => {
      const input = el("input", { type: "radio", name, value: id, required: true, onchange: () => onchange && onchange(id) });
      input.checked = id === value;
      return el("label", { class: "bubble" }, input,
        el("span", { class: "ring", "aria-hidden": "true" }, String.fromCharCode(65 + i), scribble()),
        el("span", {}, label));
    }));
  }

  const nameOf = (list, id) => (list.find((x) => x[0] === id) || [id, id])[1];
  const size = (b) => !b ? null : b < 1048576 ? Math.max(1, Math.round(b / 1024)) + " KB" : (b / 1048576).toFixed(1) + " MB";
  const safeLink = (u) => /^https:\/\//i.test(u || "") ? u : null;

  function details(p, hideExam) {
    return [!hideExam && nameOf(S.exams, p.exam), nameOf(S.kinds, p.kind), p.year, p.link_url ? "Link to another site" : size(p.file_size),
      p.shared_by && "Shared by " + p.shared_by].filter(Boolean).join(", ");
  }

  function message(e) {
    const m = String((e && e.message) || e);
    if (/QUEUE_FULL/.test(m)) return "Too many PDFs are waiting for review right now. Try again tomorrow.";
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Could not reach the server. Check your internet and try again.";
    if (/Invalid login/i.test(m)) return "Email or password is wrong.";
    if (/Object not found/i.test(m)) return "The file for this entry is missing.";
    return m;
  }

  let timer;
  function toast(text) {
    let t = document.querySelector(".toast");
    if (!t) { t = el("div", { class: "toast", role: "status" }); document.body.append(t); }
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => t.classList.remove("show"), 5000);
  }

  function openControl(p) {
    if (p.link_url) {
      const href = safeLink(p.link_url);
      return href ? el("a", { class: "btn", href, target: "_blank", rel: "noopener noreferrer nofollow", "aria-label": "Open link: " + p.title }, "Open link") : null;
    }
    return el("button", {
      class: "btn", type: "button", "aria-label": "Open PDF: " + p.title, onclick: async () => {
        // The tab must open during the click, or phones block it.
        const w = API.live ? window.open("", "_blank") : null;
        try {
          const url = await API.fileUrl(p);
          if (w) { w.opener = null; w.location.replace(url); } else location.href = url;
        } catch (e) { if (w) w.close(); toast(message(e)); }
      }
    }, "Open PDF");
  }

  document.querySelectorAll("[data-site-name]").forEach((n) => { n.textContent = S.name; });
  document.title = document.title.replace("PrepShelf", S.name);
  if (!API.live) {
    document.body.prepend(el("p", { class: "preview" }, "Preview mode. These PDFs are examples and changes stay in this browser. Follow GUIDE.md to go live."));
  }

  window.UI = { el, bubbles, nameOf, details, message, toast, openControl };
})();
