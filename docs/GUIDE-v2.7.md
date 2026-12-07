# Guide — v2.7 features

## 1. Install, run, build
```
npm install        # no dependencies are required; this just checks the project
npm run dev        # http://localhost:5173   (public site)   /admin.html (admin)
npm test           # 12 automated tests (rating maths, samples, typography CSS)
npm run build      # creates dist/ (the folder that is deployed)
```
With empty `config.js` the site runs in **local preview mode** (data kept in this browser only). Use "Local preview" on the admin login to try everything without Supabase.

## 2. Connect Supabase (once)
1. Create a project at supabase.com.
2. SQL Editor → run `supabase/schema.sql` (safe to run again). Existing projects upgrading from v2.6 also run `supabase/migrations/20261207000000_protect_review_notes.sql` (it removes a policy that let visitors read private review notes).
3. Authentication → Users → add your admin e-mail/password. Then in SQL Editor:
   `insert into public.admin_users (user_id) select id from auth.users where email = 'YOU@EXAMPLE.COM';`
4. Put the Project URL and the **anon/public** key in `config.js`, or (recommended for GitHub/Vercel) set environment variables `SUPABASE_URL` and `SUPABASE_ANON_KEY` (see `.env.example`) — `npm run build` writes them into `dist/config.js`. Never use the service-role key.
5. Open `/admin.html`, sign in.

## 3. Save Draft → Preview → Publish
* **Save Draft** (any panel) stores your edits in the private `draft` row. Visitors never see it.
* **Preview draft** (top bar) opens the real website with your draft; only a signed-in admin can load it.
* **Publish** copies the draft to the live `main` row. The top pill says *Edits not saved yet*, *Draft saved — not published* or *Live is up to date*. The word "Published" on a testimonial only means "ready"; it goes live when you click **Publish**.
* **Discard** (Version history / Publish area) resets the draft to the live site. The browser warns if you leave with unsaved edits.

## 4. Testimonials (Admin → Testimonials & Reviews)
* **+ Add Testimonial**, or **Edit** any row. Fields: Project / Service Title, Client Name, Full Review, Star Rating (1–5), optional Client Image (URL or upload), Publication Status (Draft / Published / Unpublished), Enabled.
* **Preview** shows the moving card and the pop-up exactly as visitors see them. ↑ ↓ reorders. **Delete** asks first. More than 20 records are supported; nothing is hard-coded.
* The **20 supplied reviews are fictional samples**: unpublished, badged *Sample*, never shown publicly, never counted. To use a slot for a real client: edit the text → untick *Fictional sample record* → set Published → Save → **Publish** the website.
* **Seeing the section filled in:** on the live website the Testimonials section stays empty ("No Ratings Yet") until at least one genuine review is Published. To see the 20 samples inside the real section, click **Preview draft** (or the link above the list). Only a signed-in admin sees them there, each marked SAMPLE. Visitors never see them.
* Card order is always **Project / Service title → Client name → Review**. Clicking a card opens the full review with stars; **View All Reviews** expands every published review (with a 5→1 star breakdown) and **Show Less** collapses it. The moving row stays visible.
* Reviews sent by visitors through the public form still arrive as *pending* under "Reviews submitted by visitors". Approving one shows it and counts it (duplicates are ignored).

### How the rating is calculated
`Average = sum of star ratings ÷ number of rated testimonials`, over testimonials that are **Published + Enabled + not a Sample + have a rating of 1–5**. The unrounded value is kept; only the display is rounded to one decimal (`54 ÷ 11 = 4.909 → ★ 4.9/5 | Based on 11 Reviews`). Drafts, unpublished, disabled, deleted, samples and unrated records are excluded; duplicates (same id or identical client+title+text) count once. No eligible ratings → "No Ratings Yet". It is recalculated every time the page loads, so adding, editing, unpublishing, deleting or republishing changes it after you Publish.

## 5. Typography (Admin → Typography)
Pick an element (main heading, section headings, subheadings, paragraphs, descriptions, small labels, buttons, portfolio titles, testimonials heading/title/client/text, Tools I Use heading, Open for Work). Choose Desktop / Tablet (≤1024px) / Mobile (≤640px) and set size, weight, line height, letter spacing, alignment, colour. "Original" values are measured from your real site; only values you change are saved, and *Reset* returns one value to the original. Each element has its own CSS selectors, so changing one does not change another. Tablet/mobile values override desktop only on those screens.

## 6. Other panels
* **Tools I Use** – add, rename, reorder, hide (untick *Show this tool*), delete, upload icons. The strip keeps its scrolling animation. Heading is now ~13 % smaller by default.
* **Open for Work** – show/hide, text, colour, position, size (%). The badge is ~15 % larger than v2.6 by default.
* **Sections & Layout** – visibility, order, space above/below, background (original / transparent / custom).
* **Portfolio** – add, edit, delete, reorder, hide, upload images, links, button labels (unchanged from v2.6; all 22 existing projects preserved).

## 7. GitHub and deployment
```
git init && git add . && git commit -m "Website v2.7"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
git push -u origin main
```
`.gitignore` already excludes `node_modules`, `dist` and `.env`. On **Vercel**: Import the repo → Build command `npm run build`, Output `dist` (already in `vercel.json`) → add `SUPABASE_URL` and `SUPABASE_ANON_KEY` environment variables → Deploy. Each push to `main` redeploys; **content changes do not need a redeploy** — they go live with the admin Publish button.
