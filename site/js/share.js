(function () {
  const S = window.SITE, $ = (s) => document.querySelector(s), form = $("#share");
  const MAX = 20 * 1024 * 1024;
  let sentRow = null; // details already saved, only the file upload is left
  UI.bubbles($("#exam"), "exam", S.exams);
  UI.bubbles($("#kind"), "kind", S.kinds);
  form.year.max = new Date().getFullYear() + 1;

  function source() {
    const link = form.source.value === "link";
    $("#file-box").hidden = link;
    $("#link-box").hidden = !link;
    form.file.required = !link;
    form.link.required = link;
  }
  form.querySelectorAll("[name=source]").forEach((r) => r.addEventListener("change", source));
  source();

  form.file.addEventListener("change", () => {
    const f = form.file.files[0];
    if (f && !form.title.value) form.title.value = f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").slice(0, 140);
  });

  async function checkFile(f) {
    if (f.size > MAX) throw new Error("This PDF is over 20 MB. Compress it, or put it on Google Drive and share the link.");
    const head = new TextDecoder("latin1").decode(await f.slice(0, 1024).arrayBuffer());
    if (!head.includes("%PDF-")) throw new Error("This file is not a PDF. Choose a file that ends in .pdf.");
  }

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const err = $("#error"), b = $("#send");
    err.hidden = true;
    b.disabled = true;
    b.textContent = "Sending…";
    try {
      const v = (n) => form[n].value.trim() || null;
      const isLink = form.source.value === "link", file = form.file.files[0];
      if (!isLink) await checkFile(file);
      if (isLink && !/^https:\/\//i.test(v("link"))) throw new Error("The link must start with https://");
      const id = crypto.randomUUID();
      const row = {
        id, title: v("title"), exam: form.exam.value, kind: form.kind.value,
        year: v("year") ? Number(v("year")) : null, description: v("description"), shared_by: v("shared_by"),
        file_path: isLink ? null : id + ".pdf", file_size: isLink ? null : file.size, link_url: isLink ? v("link").replace(/^https/i, "https") : null
      };
      // After a failed upload, resend the file to the same entry instead of making a second one.
      const print = JSON.stringify({ ...row, id: 0, file_path: 0 });
      let target = sentRow && sentRow.print === print ? sentRow.row : null;
      if (!target) { await API.create(row); target = row; sentRow = { print, row }; }
      if (!isLink) {
        try { await API.upload(target.file_path, file); }
        catch (e) { throw new Error("The file did not finish uploading. Press the button to try again. (" + UI.message(e) + ")"); }
      }
      sentRow = null;
      form.hidden = true;
      $("#intro").hidden = true;
      $("#done").hidden = false;
      $("#done-title").textContent = target.title;
      $("#done h1").focus();
    } catch (e) {
      err.textContent = UI.message(e);
      err.hidden = false;
      err.focus();
    }
    b.disabled = false;
    b.textContent = "Send for review";
  });
  $("#another").addEventListener("click", () => {
    form.reset(); source();
    form.hidden = false; $("#intro").hidden = false; $("#done").hidden = true;
    scrollTo(0, 0);
  });
})();
