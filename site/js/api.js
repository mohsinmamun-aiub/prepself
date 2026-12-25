// Talks to Supabase. With no keys in config.js it uses example data in this browser only.
(function () {
  const S = window.SITE;
  const live = Boolean(S.supabaseUrl && S.supabaseKey);
  const BUCKET = "pdfs";
  const fail = (e) => { if (e) throw e; };

  function liveApi() {
    const db = window.supabase.createClient(S.supabaseUrl, S.supabaseKey);
    async function all(status) {
      const rows = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await db.from("pdfs").select("*").eq("status", status)
          .order("created_at", { ascending: false }).order("id").range(from, from + 999);
        fail(error);
        rows.push(...data);
        if (data.length < 1000) return rows;
      }
    }
    return {
      list: () => all("approved"),
      pending: () => all("pending"),
      async create(row) { fail((await db.from("pdfs").insert(row)).error); },
      async upload(path, file) {
        fail((await db.storage.from(BUCKET).upload(path, file, { contentType: "application/pdf" })).error);
      },
      async fileUrl(pdf) {
        const { data, error } = await db.storage.from(BUCKET).createSignedUrl(pdf.file_path, 3600);
        fail(error);
        return data.signedUrl;
      },
      async report(pdf_id, reason) { fail((await db.from("reports").insert({ pdf_id, reason })).error); },
      async reports() {
        const { data, error } = await db.from("reports").select("*, pdfs(*)").order("created_at", { ascending: false });
        fail(error);
        return data;
      },
      async closeReport(id) { fail((await db.from("reports").delete().eq("id", id)).error); },
      async update(id, changes) {
        const { data, error } = await db.from("pdfs").update(changes).eq("id", id).select("id");
        fail(error);
        if (!data.length) throw new Error("Nothing was changed. Sign in again and retry.");
      },
      async remove(pdf) {
        if (pdf.file_path) fail((await db.storage.from(BUCKET).remove([pdf.file_path])).error);
        fail((await db.from("pdfs").delete().eq("id", pdf.id)).error);
      },
      async isAdmin() {
        const { data: s } = await db.auth.getSession();
        if (!s.session) return false;
        const { data, error } = await db.rpc("is_admin");
        fail(error);
        return data === true;
      },
      async signIn(email, password) { fail((await db.auth.signInWithPassword({ email, password })).error); },
      async signOut() { await db.auth.signOut(); }
    };
  }

  function demoApi() {
    const KEY = "prepshelf-preview";
    const mk = (id, status, title, exam, kind, year, description, shared_by, mb) => ({
      id, status, title, exam, kind, year, description, shared_by, link_url: null,
      file_path: id + ".pdf", file_size: mb * 1048576, created_at: new Date().toISOString()
    });
    const seed = () => ({
      pdfs: [
        mk("e1", "approved", "Example: Writing Task 2 essay plans", "ielts", "notes", null, "One-page outlines for opinion, discussion and problem essays.", "Example student", 1.4),
        mk("e2", "approved", "Example: Listening practice, sections 1 to 4", "ielts", "practice", 2025, "Four practice sets with an answer key on the last page.", null, 6.2),
        mk("e3", "approved", "Example: Unit A question paper", "university", "questions", 2024, "Physics, chemistry and maths questions.", "Example student", 3.1),
        mk("e4", "approved", "Example: English grammar for admission tests", "university", "book", null, "Short rules followed by exercises.", null, 9.8),
        mk("e5", "approved", "Example: Biology quick revision", "medical", "notes", null, "Diagrams and key terms, chapter by chapter.", null, 4.5),
        mk("e6", "approved", "Example: Higher maths problem set", "engineering", "practice", 2025, "120 problems, worked answers included.", "Example student", 2.7),
        mk("e7", "pending", "Example: Reading tips for matching headings", "ielts", "notes", null, "Waiting for the admin to check it.", "Example student", 0.8)
      ],
      reports: [{ id: "r1", pdf_id: "e4", reason: "Example report: page 12 is missing.", created_at: new Date().toISOString() }]
    });
    let d;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ }
    d = d || seed();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* preview only */ } };
    const by = (s) => d.pdfs.filter((p) => p.status === s);
    return {
      list: async () => by("approved"),
      pending: async () => by("pending"),
      async create(row) { d.pdfs.unshift({ ...row, status: "pending", created_at: new Date().toISOString() }); save(); },
      async upload() {},
      async fileUrl() { throw new Error("This is an example. PDFs open once you connect the site (see GUIDE.md)."); },
      async report(pdf_id, reason) { d.reports.unshift({ id: crypto.randomUUID(), pdf_id, reason, created_at: new Date().toISOString() }); save(); },
      reports: async () => d.reports.map((r) => ({ ...r, pdfs: d.pdfs.find((p) => p.id === r.pdf_id) })),
      async closeReport(id) { d.reports = d.reports.filter((r) => r.id !== id); save(); },
      async update(id, c) { Object.assign(d.pdfs.find((p) => p.id === id), c); save(); },
      async remove(pdf) {
        d.pdfs = d.pdfs.filter((p) => p.id !== pdf.id);
        d.reports = d.reports.filter((r) => r.pdf_id !== pdf.id); save();
      },
      isAdmin: async () => true,
      signIn: async () => {},
      signOut: async () => {}
    };
  }

  window.API = Object.assign(live ? liveApi() : demoApi(), { live });
})();
