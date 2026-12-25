(async function () {
  const S = window.SITE, { el } = UI, $ = (s) => document.querySelector(s);
  const q = new URLSearchParams(location.search);
  const has = (list, v) => list.some((x) => x[0] === v) ? v : "";
  const f = { exam: has(S.exams, q.get("exam")), kind: has(S.kinds, q.get("kind")), text: q.get("q") || "" };
  const PAGE = 30;
  let rows = null, shown = PAGE;

  const exams = [["", "All exams"], ...S.exams], kinds = [["", "Everything"], ...S.kinds];
  function drawFilters() {
    UI.bubbles($("#exam"), "exam", exams, f.exam, (v) => { f.exam = v; changed(); });
    UI.bubbles($("#kind"), "kind", kinds, f.kind, (v) => { f.kind = v; changed(); });
    $("#search").value = f.text;
  }
  function changed() {
    shown = PAGE;
    const p = new URLSearchParams();
    if (f.exam) p.set("exam", f.exam);
    if (f.kind) p.set("kind", f.kind);
    if (f.text) p.set("q", f.text);
    const s = p.toString();
    try { history.replaceState(null, "", s ? "?" + s : location.pathname); } catch { /* opened as a local file */ }
    draw();
  }

  function report(p) {
    const d = $("#report"), form = d.querySelector("form");
    form.reset();
    $("#report-title").textContent = p.title;
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const b = form.querySelector("[type=submit]");
      b.disabled = true;
      try { await API.report(p.id, form.reason.value.trim()); d.close(); UI.toast("Report sent. We will check this PDF."); }
      catch (e) { UI.toast(UI.message(e)); }
      b.disabled = false;
    };
    d.showModal();
  }

  function draw() {
    if (!rows) return;
    const words = f.text.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = rows.filter((p) => {
      if (f.exam && p.exam !== f.exam || f.kind && p.kind !== f.kind) return false;
      const hay = [p.title, p.description, p.year, UI.details(p)].join(" ").toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    $("#count").textContent = hits.length + (hits.length === 1 ? " PDF" : " PDFs") + (f.exam ? " for " + UI.nameOf(S.exams, f.exam) : "") + (hits.length > 1 ? ", newest first" : "");
    $("#list").replaceChildren(...hits.slice(0, shown).map((p) => el("li", { class: "paper labelled" },
      el("span", { class: "exam c" + (S.exams.findIndex((x) => x[0] === p.exam) % 6) }, UI.nameOf(S.exams, p.exam)),
      el("div", {},
        el("h3", {}, p.title),
        p.description && el("p", {}, p.description),
        el("p", { class: "meta" }, UI.details(p, true))),
      el("div", { class: "actions" }, UI.openControl(p),
        el("button", { class: "quiet", type: "button", "aria-label": "Report a problem with " + p.title, onclick: () => report(p) }, "Report")))));
    $("#more").hidden = hits.length <= shown;
    const empty = $("#empty");
    empty.hidden = hits.length > 0;
    if (!hits.length) {
      const filtered = f.exam || f.kind || f.text;
      empty.replaceChildren(
        el("p", {}, filtered ? "No PDFs match yet. Have one? Share it and help the next candidate." : "The shelf is empty. Be the first to share a PDF."),
        el("a", { class: "btn", href: "share.html" }, "Share a PDF"),
        filtered && el("button", { class: "quiet", type: "button", onclick: () => { f.exam = f.kind = f.text = ""; drawFilters(); changed(); } }, "Clear choices"));
    }
  }

  drawFilters();
  $("#search").addEventListener("input", (e) => { f.text = e.target.value; changed(); });
  $("#finder").addEventListener("submit", (e) => { e.preventDefault(); $("#results").scrollIntoView(); });
  $("#more").addEventListener("click", () => { shown += PAGE; draw(); });
  $("#cancel-report").addEventListener("click", () => $("#report").close());

  async function load() {
    $("#count").textContent = "Loading PDFs…";
    $("#empty").hidden = true;
    try { rows = await API.list(); draw(); }
    catch (e) {
      $("#count").textContent = "PDFs could not load";
      $("#empty").hidden = false;
      $("#empty").replaceChildren(el("p", {}, UI.message(e)), el("button", { class: "btn", type: "button", onclick: load }, "Try again"));
    }
  }
  load();
})();
