(function () {
  const S = window.SITE, { el } = UI, $ = (s) => document.querySelector(s);
  let tab = "pending", data = { pending: [], approved: [], reports: [] };

  // Runs an action with its button disabled, then reloads the lists.
  const act = (label, fn, done, cls = "quiet") => el("button", {
    class: cls, type: "button", onclick: async (ev) => {
      const b = ev.currentTarget;
      b.disabled = true;
      try { if ((await fn()) !== false) { UI.toast(done); await load(); } }
      catch (e) { UI.toast(UI.message(e)); }
      b.disabled = false;
    }
  }, label);

  const remove = (p) => act("Delete", async () => {
    if (!confirm('Delete "' + p.title + '"? The PDF is removed for good.')) return false;
    await API.remove(p);
  }, "Deleted", "quiet danger");

  function select(list, value) {
    const known = list.some((x) => x[0] === value) ? list : [...list, [value, value]];
    return el("select", {}, known.map(([id, n]) => el("option", { value: id, selected: id === value }, n)));
  }
  function editor(p) {
    const title = el("input", { value: p.title, maxlength: 140 }), exam = select(S.exams, p.exam), kind = select(S.kinds, p.kind);
    const about = el("textarea", { maxlength: 400, rows: 2 }, p.description || "");
    return el("details", {}, el("summary", {}, "Edit details"),
      el("label", {}, "Title", title), el("label", {}, "Exam", exam), el("label", {}, "Type", kind), el("label", {}, "Description", about),
      act("Save changes", () => {
        if (title.value.trim().length < 3) throw new Error("The title needs at least 3 letters.");
        return API.update(p.id, { title: title.value.trim(), exam: exam.value, kind: kind.value, description: about.value.trim() || null });
      }, "Changes saved", "btn"));
  }
  function item(p, ...buttons) {
    return el("li", { class: "paper" },
      el("div", {}, el("h3", {}, p.title), p.description && el("p", {}, p.description),
        el("p", { class: "meta" }, UI.details(p) + ". Sent " + new Date(p.created_at).toLocaleDateString()),
        p.link_url && el("p", { class: "meta" }, p.link_url), editor(p)),
      el("div", { class: "actions" }, UI.openControl(p), buttons));
  }

  function draw() {
    const views = {
      pending: [data.pending.map((p) => item(p, act("Approve", () => API.update(p.id, { status: "approved" }), "Approved. It is live now.", "btn go"), remove(p))), "Nothing is waiting. New PDFs appear here."],
      approved: [data.approved.map((p) => item(p, act("Hide", () => API.update(p.id, { status: "pending" }), "Hidden. It is back in Waiting."), remove(p))), "No PDFs are live yet. Approve one from Waiting."],
      reports: [data.reports.map((r) => el("li", { class: "paper" },
        el("div", {}, el("h3", {}, r.reason), el("p", { class: "meta" }, "About: " + (r.pdfs ? r.pdfs.title : "a deleted PDF"))),
        el("div", { class: "actions" }, r.pdfs && UI.openControl(r.pdfs), act("Mark as solved", () => API.closeReport(r.id), "Report solved"),
          r.pdfs && remove(r.pdfs)))), "No reports."]
    };
    const [rows, empty] = views[tab];
    $("#list").replaceChildren(...(rows.length ? rows : [el("li", { class: "none" }, empty)]));
    document.querySelectorAll("[data-tab]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
      b.querySelector("span").textContent = data[b.dataset.tab].length;
    });
  }
  async function load() {
    const [pending, approved, reports] = await Promise.all([API.pending(), API.list(), API.reports()]);
    data = { pending, approved, reports };
    draw();
  }
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.tab; draw(); }));

  async function start(afterLogin) {
    const err = $("#error");
    err.hidden = true;
    try {
      const ok = await API.isAdmin();
      $("#login").hidden = ok;
      $("#desk").hidden = !ok;
      $("#out").hidden = !ok || !API.live;
      if (ok) await load();
      else if (afterLogin) { await API.signOut(); throw new Error("This account is not an admin. Run make-me-admin.sql first (see GUIDE.md)."); }
    } catch (e) { err.textContent = UI.message(e); err.hidden = false; }
  }
  $("#login").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget, b = f.querySelector("button");
    b.disabled = true;
    try { await API.signIn(f.email.value.trim(), f.password.value); f.password.value = ""; await start(true); }
    catch (e) { $("#error").textContent = UI.message(e); $("#error").hidden = false; }
    b.disabled = false;
  });
  $("#out").addEventListener("click", async () => { await API.signOut(); location.reload(); });
  start(false);
})();
