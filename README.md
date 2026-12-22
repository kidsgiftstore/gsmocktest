# GS Mock Test

Free mock tests for Indian government exams (SSC, UPSC, Banking, Railway, Defence, Police, State PSC, Teaching and more), in Hindi and English, with a login-protected admin dashboard.

- `public/` : the website (HTML, CSS, JS, data)
- `src/worker.js` : Cloudflare Worker (admin login, admin API, saves tests and blog posts in KV)
- `wrangler.jsonc` : Cloudflare config
- `tools/` : optional Python scripts for the exam catalogue

## Deploy (GitHub + Cloudflare)

1. Create a new GitHub repository and upload everything in this folder (keep the folder structure).
2. In Cloudflare: **Workers & Pages -> Create -> Import a repository**, pick the repo. Keep the project name the same as `name` in `wrangler.jsonc` (currently `dgvss`). Build command: empty. Deploy command: `npx wrangler deploy`.
   If a Worker with that name already exists, open it and use **Settings -> Builds -> Connect** to link the repo instead.
3. The first deploy creates the KV storage (`DB`) automatically. If Cloudflare asks for a KV ID, create a KV namespace in the dashboard and put its id in `wrangler.jsonc` under `kv_namespaces`.
4. Open the Worker -> **Settings -> Variables and Secrets** and add these as **Secret**:
   - `ADMIN_USER` : your admin username
   - `ADMIN_PASS` : your admin password
   - `SESSION_SECRET` : (optional) any long random text
   Save and deploy. The username and password are never stored in this repo.
5. Open `https://<your-site>/admin`, log in, and add tests or blog posts. They go live immediately.

Every `git push` to the repo deploys the site again. Tests and posts added from the admin live in KV, so a new deploy does not remove them.

## Admin

- **Mock tests**: new test (manual questions or CSV import), edit, delete. Built-in tests can be edited or hidden too.
- **Blog posts**: new, edit, delete.
- **Home banners**: image slider under the header for promoting courses. Upload an image (best size 1600 x 600 px, it is shrunk automatically) or paste an https image link, add an optional click link, set the order, and switch banners on or off. Up to 10 banners; images are stored in KV.
- Login uses an HttpOnly cookie that expires after 12 hours. After 5 wrong attempts from one IP, login is locked for 15 minutes.
- To change the password: edit the `ADMIN_PASS` secret in Cloudflare. All old sessions stay valid until they expire unless you also change `SESSION_SECRET`.

## Run locally

```
npm install
```
Create a file `.dev.vars` (it is git-ignored). Put the values in double quotes, because `#` starts a comment otherwise:
```
ADMIN_USER="admin"
ADMIN_PASS="your-password"
```
Then `npm run dev` and open http://localhost:8787/admin

## Edit the exam catalogue

Exams, categories, patterns and syllabus topics live in `tools/exam_list.py` and `tools/exam_meta.py`. After editing run `python tools/build_exams.py` (writes `public/data/exams.json`). To rebuild the built-in test index run `python tools/build_index.py`. `python tools/build_sitemap.py https://yourdomain.com` creates `sitemap.xml`.

## Notes

- Exam patterns and official website names follow commonly published information. Check them against each year's notification.
- Privacy, Terms and Disclaimer pages are templates. Review them before going live.
- The logo is in `public/assets/img/` (`logo.png`, `logo-sm.png`) and the favicon is `public/favicon.png`. Replace these files to change the logo.
- Set your contact email in `public/assets/js/config.js`.
