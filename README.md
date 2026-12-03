# Living Donor Journey

A small bilingual (English and Bahasa Malaysia) website for people thinking about giving a kidney while alive, in Malaysia. I made it in my spare time, as a prospective living donor myself, because I wanted something simple to learn from.

Live site: [mykidney.riril.dev](https://mykidney.riril.dev)

> **For learning only. This is not medical advice.** This is a personal project. It is not connected to the Ministry of Health Malaysia, Hospital Kuala Lumpur or the National Transplant Centre. **No doctor has reviewed it yet.**

## What is in it

It takes you through 10 steps: how kidneys work, who can donate, blood group matching, the check-ups, feelings, family and faith, money and work, the surgery, recovery, long-term health, and life after donating. Each step ends with a real-life question. You can save the questions you want to ask your transplant team.

- A blood group checker, a grid of 10,000 people showing risk, and a chart of dialysis against transplant survival
- Myth or fact quiz, a glossary, and a list of your questions that you can export
- **Doctor review mode**: 34 key claims, each with its source. A doctor can mark each one *Accurate*, *Needs change* or *Unsure*, add notes, and copy the result as text
- 18 numbered references (MOH Malaysia, medical papers, NICE)
- Works on phones, and works with a keyboard

## Run it

It is one HTML file plus the `fonts/` and `vendor/` folders. There is no build step. It is part of a small family of apps I call My Kidney.

- **On your computer:** run `python3 -m http.server` in this folder and open http://localhost:8000. Opening the file directly also works, but the fonts may not load.
- **On GitHub Pages:** go to Settings > Pages, set the source to "Deploy from a branch", pick `main` and `root`, and save. The site appears at `https://<your-username>.github.io/living-donor-journey/`.

## Small details

- **Look:** it is meant to feel like a paper clinic booklet. Headings use Newsreader and body text uses Atkinson Hyperlegible Next, a font made for people with low vision. Both fonts are in `fonts/` under the SIL Open Font License.
- **Quick quiz:** five questions before step 1 (you can skip it) and the same five at the end, so you can see what changed. Answers stay in your browser.
- **Printable handout:** the last page prints a one-page A4 sheet with your saved questions (or five suggested ones), your progress, space for notes, and a QR code back to the site. Nothing is sent anywhere.
- **Links:** every view has its own address (`?step=1` to `?step=12`, `?check`, `?review`), so the back button works and you can link to one step.
- **Visit counts:** the riril.dev domain uses Cloudflare Web Analytics, which uses no cookies and no personal data. It only counts page views for each address.
- **Kidney on the cover:** drawn with [three.js](https://threejs.org) (MIT licence, in `vendor/`). It loads after the page shows. On phones without WebGL, or with data saver on, a flat drawing stays instead.

## Editing the content

Everything is in `index.html`. The content is plain JavaScript data near the top of the `<script>` block, so you can change the text without touching the app code:

| What | Where (search for) | Notes |
|---|---|---|
| Version and "sources checked" date | `const EDITION` | Update this when the content changes |
| Interface text (buttons, headings) | `const UI` | Has `en` and `ms` versions |
| Reference list | `const REFS` | Numbered by position (1-based) |
| Which references each stage cites | `const STAGE_REFS` | One array per stage |
| Claims shown in clinician review | `const CLAIMS` | `[stageIndex, "claim text", [refNumbers]]` |
| The 10 stages | `const STAGES` | `body`, `q` (scenario), `questions`; every text has `en` and `ms` |
| Myth-or-fact statements | `const MYTHS` | |
| Glossary | `const GLOSSARY` | |
| Risk-grid numbers | `const RISKS` | Counts out of 10,000 |
| "Where to go next" | `const NEXT` | |

**Rules for changing content**

1. Every new fact needs a source in `REFS` and an entry in `CLAIMS`.
2. Change **both** `en` and `ms` text.
3. For policy, use Malaysian official sources (MOH, NTC, MMC). For medical numbers, use peer-reviewed papers.
4. Bump `EDITION.version` and `EDITION.checked`.

## Still to do

- [ ] A Malaysian transplant team to review the content
- [ ] A native speaker and a doctor to check the Bahasa Malaysia text
- [ ] Some MOH sources are from 2011. Check that they still apply
- [ ] Nothing yet for transplant recipients or liver donation
- [ ] Sources still needed for the NSAID advice and the waiting-list claims
- [ ] Ideas: Chinese and Tamil versions, offline use

## Other pages

### Food and your kidneys (`?food`)

A separate page, linked from the cover and step 10. You pick your situation (healthy or donor, kidney disease without dialysis, on dialysis, or transplant recipient) and see guidance with sources. A "Healthy or not?" game checks 12 common Malaysian food beliefs. On purpose, it gives no gram or millilitre limits for kidney patients. It is marked as a draft until a dietitian reviews it, and its 15 claims are in doctor review mode as group F.

It also has a **food checker**. Type what you ate, or tap a quick add, and each food gets a label for your situation (avoid, watch or good). It also shows a Healthy Plate and swap ideas. It knows about 75 Malaysian foods and drinks, tagged by type (salt, sugar, potassium, phosphorus, fluid, star fruit, tacrolimus interaction, food safety and so on), never by amount. What you type stays in your browser.

### Doctor review (`?review`)

Made for busy doctors. They pick which sections to review (with time estimates), then see one claim per card. **Accurate** moves on by itself. Factual error, wording and unsure open a box for suggested wording or a note. Keys 1 to 4 mark a claim, and the arrow keys move. Each section ends with a 1 to 5 clarity rating. At the end there are general comments, an optional endorsement for patient education (yes, yes after corrections, not at this time), the reviewer's details and **Submit**. Submit saves to Cloudflare D1 and gives a reference such as `REV-0007`. Progress is saved in the browser, so reviewers can stop, come back, or send part of a review.

- `functions/api/review.js`: `POST /api/review` checks and stores a review. It has a hidden trap field for bots and allows 5 reviews per connection per day.
- `functions/api/review-status.js`: `GET /api/review-status` is a public summary. It counts **only reviews with `status='verified'`**, and only each person's newest review.
- `db/schema.sql`: the tables `reviews`, `review_items` and `stage_ratings`.
- A claim is identified by a hash of its English text. If you rewrite a claim, its count starts again, and old marks stay with the old wording.

**Setup:** in the Pages project, go to Settings > Bindings, add a D1 database with the variable name `DB` and the database `mykidney-reviews`. Without it the site still works. Submit shows an error and offers "Copy as text".

**Checking a reviewer:** look up the name and registration number on the MMC register first.

```sql
SELECT ref,name,role,hospital,reg_no,email,endorse,created_at FROM reviews WHERE status='pending';
UPDATE reviews SET status='verified', verified_at=datetime('now') WHERE ref='REV-0007';
UPDATE reviews SET status='rejected', admin_note='reason' WHERE ref='REV-0008';
```

### My Journey (`?diary`)

A private diary for a donor going through the check-ups. After each visit, a five-step note records the date and place, which tests were done, what the team said, the next visit with things to prepare, and an optional private note. The page shows the next visit with a countdown, a checklist and questions to ask (your saved ones plus your own). It also shows which tests you have recorded and a timeline of visits.

- **Papers:** each visit can hold photos or PDFs (forms, letters, appointment cards). They are stored on your device in IndexedDB. Big photos are shrunk to 2000px. They are included in the backup file and are never added to family messages.
- **Calendar:** the next visit can go into your phone calendar (.ics) or Google Calendar, with a reminder the evening before. If the 24-hour urine collection is ticked, there is also a 7am reminder the day before.
- **Update my family:** writes a short or long message in English or Bahasa Malaysia from a logged visit. You can edit it, then send it with WhatsApp or the share sheet, or copy it. Private notes are never included.
- **Privacy:** everything is stored in your browser (IndexedDB, with localStorage as a backup plan). Nothing goes to a server. You can save and restore a JSON backup. The site can be installed as an app (`manifest.webmanifest`, `sw.js`, `icons/`). On iPhone, installing matters, because Safari can clear website data after 7 days of not using the site.

## Contributing

Fork the repo, make your changes, and open a pull request. Say what you changed and which sources support it.

## Licence

[MIT](LICENSE). You can use, copy, change and share it, with credit. The sources it points to still belong to their publishers.
