# GS Mock Test

Government exam mock tests, PYQ, daily current affairs (newspaper style), blog and a full admin panel.
Hosting: **GitHub -> Cloudflare Pages** (auto-deploy). Database: Cloudflare D1. Auto-translation: Cloudflare Workers AI.

## Folder guide

| Path | Kya hai |
|---|---|
| `index.html`, `tests.html`, `exam.html`, `result.html`, `blog.html`, `current-affairs.html`, `admin.html` | Website ke pages |
| `assets/` | CSS, JS, logo |
| `data/` | Built-in sample tests aur categories (admin se bane tests database me rehte hain) |
| `functions/` | Cloudflare backend (login, database, blog page, sitemap). **Isko upload karna zaroori hai** |
| `_headers` | Security headers |

## Deploy karne ke steps (ek baar)

### 1. GitHub par upload
Zip ko **extract** kijiye aur andar ki saari files/folders repo ke **root** me upload kijiye (`index.html` repo ke root me dikhni chahiye, `functions` folder bhi). Baad me kisi file ko badal kar upload karenge to Cloudflare apne aap naya deploy kar dega.

### 2. Cloudflare Pages se connect
1. Cloudflare dashboard -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
2. Apna GitHub repo chuniye.
3. **Framework preset: None**. **Build command: khali chhod dein**. **Build output directory: `/`** (ya `.`).
4. **Save and Deploy**.

### 3. Database (D1) jodna
1. Dashboard -> **Storage & Databases** -> **D1** -> **Create database** (naam: `gsmocktest`).
2. Pages project -> **Settings** -> **Bindings** -> **Add** -> **D1 database**.
   - Variable name: `DB`
   - Database: `gsmocktest`
Tables apne aap ban jaati hain, kuch aur karna nahi hai.

### 4. Auto-translate (Hindi <-> English) chalu karna
Pages project -> **Settings** -> **Bindings** -> **Add** -> **Workers AI**. Variable name: `AI`.

### 5. Admin login (secret)
Pages project -> **Settings** -> **Variables and Secrets** -> **Add** (type **Secret**):

| Name | Value |
|---|---|
| `ADMIN_USER` | aapka admin username |
| `ADMIN_PASS` | aapka admin password |
| `SESSION_SECRET` | koi bhi lambi random line (30+ characters) |

Username/password kabhi bhi code ya GitHub me nahi likhe jaate. Sirf yahin Cloudflare me rehte hain.

### 6. Dobara deploy
Bindings aur secrets naye deploy ke baad lagte hain: **Deployments** -> latest deployment ke saamne **...** -> **Retry deployment** (ya GitHub me koi chhota change commit kar dein).

Ab `https://<aapka-project>.pages.dev/admin.html` kholiye aur login kijiye.

### 7. Domain (baad me)
Pages project -> **Custom domains** -> **Set up a custom domain**.

## Admin panel kaise use karein

* **Model papers**: New paper -> title, category, exam, type (Full / Sectional / Practice / **PYQ**), time, marks.
  Questions ya to ek-ek karke likhiye ya **Paste questions** se ChatGPT/Word se seedha paste kijiye:
  ```
  1. Question text
  A) option  B) option  C) option  D) option   (har option nayi line me)
  Ans: B
  Explanation: ...
  ```
  Hindi me `(क) (ख) (ग) (घ)` aur `उत्तर: ख` bhi chalta hai.
  **Publish** karte hi paper website par card ke roop me dikhta hai.
* **Blog posts**: AI tool me bana poora article copy karke editor me paste kijiye. Headings (H2/H3), bullet points, links, tables, bold aur **FAQ section** apne aap lag jaate hain. FAQ alag box me chala jaata hai aur Google ke liye FAQ schema ban jaata hai.
  SEO panel me: SEO title, description, focus keyword, slug, canonical, noindex, image alt, SEO score aur checklist, Google preview.
* **Daily current affairs**: roz ek edition. Home page par newspaper ki tarah khulta hai.
* **Hero slides**: home ke hero me image banner jodiye (title, button aur link ke saath).
* **Exam categories**: menu, hero covers aur filters me dikhne wali exam categories aur unke exam naam badaliye.
* **Auto-translate**: sirf ek bhasha me likhiye. Save karte waqt doosri bhasha machine translation se bhar jaati hai (empty fields ke liye). Publish se pehle ek baar padh lena achha rehta hai.

## Local testing (optional)
Sirf front-end dekhne ke liye: `python3 -m http.server 8000`. Admin, likes aur blog ke liye Cloudflare backend chahiye.

## Notes
* Blog post ka URL `/blog/<slug>` hota hai aur server par render hota hai, isliye Google ko poora content, meta tags, FAQ aur schema milta hai. `/sitemap.xml` aur `/robots.txt` apne aap bante hain.
* Like/dislike: ek browser se ek vote (browser me yaad rehta hai). Server par counts rehte hain.
* Photos browser me chhoti (WebP) karke database me save hoti hain. Bahut zyada photos ke liye baad me Cloudflare R2 par shift kiya ja sakta hai.
* Built-in sample tests `data/tests/` me hain. Naya JSON test file banane par `python3 tools/build_index.py` chalayein.
