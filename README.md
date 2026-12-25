# PrepShelf

Free PDFs for IELTS and university admission exams. Anyone can open or share a PDF, and an admin checks each one before it goes live.

**Live site: https://prepself.mohsinmamun.workers.dev/**

## Features

- **Find:** filter by exam and type using answer-sheet bubbles, or search by topic or year.
- **Share:** upload a PDF (up to 20 MB) or paste a link. No account needed.
- **Review:** the admin can open, edit, approve, hide or delete every submission.
- **Report:** visitors can flag a wrong file, a broken link or a copyright problem.
- **Any screen:** works on phones, tablets and computers.

## Built with

- HTML, CSS and JavaScript, with no build step
- [Supabase](https://supabase.com) for the database, PDF storage and admin login
- [Cloudflare](https://www.cloudflare.com) for hosting

## Try it on your computer

1. Download or clone this repository.
2. In `site/config.js`, set `supabaseUrl` and `supabaseKey` to `""`.
3. Open `site/index.html` in a browser.

With both values empty, the site runs in preview mode with example PDFs. Nothing is sent to a server.

## Host your own copy

Follow [GUIDE.md](GUIDE.md). It covers the free Supabase and Cloudflare setup step by step. Use your own Supabase project, not the one in this repository.

## Project files

| Path | What it is |
| --- | --- |
| `site/` | The website. Upload this folder to the host. |
| `site/config.js` | Site name, exam list and Supabase settings |
| `database/setup.sql` | Tables, storage and access rules |
| `database/make-me-admin.sql` | Gives one account admin access |
| `GUIDE.md` | Setup guide for beginners |

## Security

- The Supabase key in `config.js` is a publishable key, which is meant to be public. Database rules control what visitors can do.
- Visitors can read only approved PDFs. Files waiting for review stay private.
- Only accounts in the `admins` table can approve, edit or delete.

## Copyright

Please share only PDFs you made or have permission to share. To ask for a removal, press **Report** next to the PDF on the site.
