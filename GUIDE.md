# Put your site online for free

You need two free accounts and no code. Do the parts in order.

- **Supabase** keeps the PDFs, the list and your admin login.
- **Cloudflare Pages** hosts the site at a free address like `prepshelf.pages.dev`.

Button names on these sites change sometimes. If one is missing, look for the closest match.

## Try it first

Double-click `site/index.html`. It opens in preview mode with example PDFs, and nothing is sent anywhere.
Open `site/admin.html` to see the approval page.

## Part 1: Supabase

1. Sign up at https://supabase.com and create a **New project** on the Free plan. Save the database password somewhere safe.
2. Open **SQL Editor**, start a new query, paste everything from `database/setup.sql` and press **Run**.
   Supabase may warn that the query is "destructive" because it replaces old rules. On a new project, that is safe to accept.
3. Open **Authentication > Users > Add user > Create new user**. Enter your email and a strong password, and turn on auto confirm.
4. Go back to **SQL Editor**, paste `database/make-me-admin.sql`, replace `YOUR-EMAIL-HERE` with that email and press **Run**.
   You should see "You are now the admin".
5. Open **Project Settings > API Keys** and copy the **publishable** key (`sb_publishable_...`).
   Copy the project URL too (`https://something.supabase.co`). It is in the **Connect** window at the top of the project.
6. Open `site/config.js` in Notepad and paste both between the quotes:

   ```js
   supabaseUrl: "https://something.supabase.co",
   supabaseKey: "sb_publishable_...",
   ```

The publishable key is meant to be public. **Never** put a key that starts with `sb_secret_` in this file.

You can change the site name and the exam list in the same file.

## Part 2: Cloudflare Pages

1. Sign up at https://dash.cloudflare.com.
2. Open **Workers & Pages > Create application > Get started > Drag and drop your files** (the Pages option).
3. Type a project name. It becomes your address: `your-name.pages.dev`.
4. Drag in the **`site` folder only**, then press **Deploy site**.

To change the site later, open the project, choose **Create deployment** and drag in the `site` folder again.

## Part 3: Check it works

1. Open your new address. The dark "Preview mode" strip should be gone.
2. Press **Share a PDF** and send a small test PDF.
3. Check that it does not appear on the home page yet.
4. Go to `your-address/admin.html`, sign in, open the PDF and press **Approve**.
5. Refresh the home page. The PDF is live.

To add your own PDFs, do the same: share, then approve.

## Free plan limits

| Limit | What it means |
| --- | --- |
| 1 GB of files | About 200 PDFs of 5 MB. For big files, put them on Google Drive and use **Paste a link**. |
| 5 GB of traffic a month | About 1,000 opens of a 5 MB PDF. |
| Sleeps after 1 week with no use | Open the Supabase dashboard and press **Restore**. |
| 40 PDFs waiting | Set by this site to stop spam. Approve or delete some to make room. |

## Before you approve a PDF

- Open it and read a few pages. Check that it matches its title.
- Do not approve scanned commercial books, such as the Cambridge IELTS series. They are copyrighted, and a complaint can get your free accounts closed.
- Good choices: your own notes, notes from friends who agree, and official samples (share the official link).
- Look at **Reports** often, and delete a PDF when its owner asks.

## About the domain

A `.pages.dev` address is free and does not expire yearly. A name like `prepshelf.com` costs money every year.
If you buy one later, connect it in your Cloudflare Pages project under **Custom domains**.
