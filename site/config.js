// The only file you need to edit. See GUIDE.md.
window.SITE = {
  name: "PrepShelf",

  // From Supabase > Project Settings > API Keys. Leave both empty for preview mode.
  // Use the PUBLISHABLE key (sb_publishable_...). Never paste a secret key here.
  supabaseUrl: "https://fycjwsljipnqtbwjmtno.supabase.co",
  supabaseKey: "sb_publishable_YSB3u33-KIq0VCR9A8PhYw_sNRLjC2p",

  // [short id, name shown on the site]. Do not change an id after PDFs use it.
  exams: [
    ["ielts", "IELTS"],
    ["university", "University admission"],
    ["medical", "Medical admission"],
    ["engineering", "Engineering admission"],
    ["abroad", "SAT, GRE, GMAT"],
    ["other", "Other exams"]
  ],
  kinds: [
    ["questions", "Question papers"],
    ["practice", "Practice tests"],
    ["notes", "Notes"],
    ["book", "Books"]
  ]
};
