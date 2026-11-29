# Living Donor Journey

An interactive, bilingual (English / Bahasa Malaysia) education simulator for people considering **living kidney donation in Malaysia**.

It walks a prospective donor through 10 stages: how kidneys work, who can donate, blood-group matching, the evaluation, emotions/family/faith, money and work, surgery, recovery, long-term health, and life after donation. Each stage ends with a real-life scenario question. Along the way, users save the questions they want to ask their transplant team.

> **For learning only. This is not medical advice.** This is an independent patient-education project, prepared by a prospective living donor. It is not affiliated with or endorsed by the Ministry of Health Malaysia, Hospital Kuala Lumpur or the National Transplant Centre. **Clinical review: pending.**

## Features

- 10 stages, each with a scenario, feedback and saveable questions
- Interactive tools: a blood-group compatibility checker, a 10,000-person risk grid, and a dialysis vs transplant survival chart
- Myth-or-fact round, glossary, and an exportable question list
- **Clinician review mode**: 34 key claims, each linked to its source, that a doctor can mark *Accurate / Needs change / Unsure* with notes, then copy as text
- 18 numbered references (MOH Malaysia, peer-reviewed papers, NICE)
- Works on phones, and is keyboard accessible

## Run it

It's one HTML file plus `fonts/` and `vendor/` folders. No build step. Part of the **My Kidney** family of apps.

**Design:** styled as a patient-held clinic booklet: warm paper, blue-black ink, rubber-stamp blue as the one accent and kidney red reserved for the organ and for risk. Headings use Newsreader; body text uses Atkinson Hyperlegible Next, a typeface designed for low-vision readers. Both fonts are self-hosted under the SIL Open Font License (see `fonts/`).

**Knowledge check:** five questions before stage 1 (optional, skippable) and the same five on the summary page, so users and clinicians can see what changed. Answers stay in the browser only.

**Clinic handout:** the summary page prints a one-page A4 sheet with the user's saved questions (or five suggested ones), progress, a blank name line, ruled space for appointment notes and a QR code back to the site. Nothing is sent anywhere.

**Addresses:** each view has its own address (`?step=1` to `?step=12`, `?check`, `?review`), so the back button works and you can link straight to a stage.

**Visit counts:** the riril.dev domain uses Cloudflare Web Analytics (no cookies, no personal data), which counts page views per address. That shows how many people reach each stage.

**Cover model:** the 3D kidney on the cover is drawn with [three.js](https://threejs.org) (MIT licence, self-hosted in `vendor/`). It loads after the page appears; on devices without WebGL, or with data saver on, the flat line drawing stays in its place.

- **Locally:** run `python3 -m http.server` in this folder and open http://localhost:8000 (opening the file directly also works, but the fonts may not load).
- **Online (GitHub Pages):** go to *Settings → Pages*, set the source to *Deploy from a branch*, choose `main` / `root`, and save. The site appears at `https://<your-username>.github.io/mykidney/`.

## Editing the content

Everything lives in `index.html`. The content is plain JavaScript data near the top of the `<script>` block, so you can edit it without touching the app logic:

| What | Where (search for) | Notes |
|---|---|---|
| Version and "sources checked" date | `const EDITION` | Update this whenever content changes |
| Interface text (buttons, headings) | `const UI` | Has `en` and `ms` versions |
| Reference list | `const REFS` | Numbered by position (1-based) |
| Which references each stage cites | `const STAGE_REFS` | One array per stage |
| Claims shown in clinician review | `const CLAIMS` | `[stageIndex, "claim text", [refNumbers]]` |
| The 10 stages | `const STAGES` | `body`, `q` (scenario), `questions`; every text has `en` and `ms` |
| Myth-or-fact statements | `const MYTHS` | |
| Glossary | `const GLOSSARY` | |
| Risk-grid numbers | `const RISKS` | Counts out of 10,000 |
| "Where to go next" | `const NEXT` | |

**Rules for content changes**

1. Every new factual claim needs a source in `REFS` and an entry in `CLAIMS`.
2. Change **both** `en` and `ms` text.
3. Prefer Malaysian official sources (MOH, NTC, MMC) for policy, and peer-reviewed sources for medical figures.
4. Bump `EDITION.version` and `EDITION.checked`.

## Known gaps / ideas

- [ ] Clinical review by a Malaysian transplant team
- [ ] Native-speaker and medical review of the Bahasa Malaysia text
- [ ] Some MOH policy sources date from 2011. Confirm they still apply
- [ ] Recipient-side content and liver donation are not covered
- [ ] Sources needed for the NSAID advice and waiting-list priority claims
- [ ] Possible additions: Chinese and Tamil translations, printable question list, offline support

## Contributing

Fork the repo, make your changes, and open a pull request describing what changed and which sources support it.

## License

[MIT](LICENSE). Free to use, copy, modify and share, with attribution. The referenced sources remain the property of their respective publishers.

## Food and your kidneys (`?food`)

A separate page, linked from the cover and Stage 10. Visitors pick their situation (healthy or donor, kidney disease not on dialysis, on dialysis, transplant recipient) and see sourced guidance. A "Healthy or not?" section checks 12 common Malaysian food beliefs. On purpose it gives no gram or millilitre limits for kidney patients. It is marked as a draft pending dietitian review, and its 15 claims are in clinician review mode as group F.

The page also has a **food checker**: type what you ate, or tap a quick add, and each food gets a verdict for the chosen situation (avoid, watch or good). It also shows a Healthy Plate balance and swap ideas. The checker uses about 75 Malaysian foods and drinks tagged by type (salt, sugar, potassium, phosphorus, fluid, star fruit, tacrolimus interaction, food safety and so on), never by amount. The list stays in the browser only. "Healthy or not?" is guess-first, with a running score.

## Clinician review (`?review`)

Built for busy clinicians: they choose which sections to review (with time estimates), then see one claim per card. **Accurate** advances automatically; factual error / wording / unsure open a suggested-wording or note box. Keys 1–4 mark, ← → move. Each section ends with a 1–5 clarity rating. Last come general comments, an optional personal endorsement for patient education (yes / yes after corrections / not at this time), then reviewer details and **Submit**, which stores to Cloudflare D1 and returns a reference (e.g. `REV-0007`). Progress is saved in the browser; reviewers can stop, resume, or submit partial work.

- `functions/api/review.js` — `POST /api/review`: validates and stores a review. Honeypot field and a limit of 5 submissions per connection per day.
- `functions/api/review-status.js` — `GET /api/review-status`: public summary. Counts **only reviews with `status='verified'`**; one person's newest review counts.
- `db/schema.sql` — tables `reviews`, `review_items`, `stage_ratings`.
- Claims are identified by a hash of their English text, so rewriting a claim starts a fresh tally; older marks stay attached to the old wording.

**Setup:** Pages project → Settings → Bindings → add D1 database, variable name `DB`, database `mykidney-reviews`. Without the binding the site still works; Submit shows an error and offers "Copy as text".

**Verifying a reviewer** (check the name / registration number on the MMC register first):

```sql
SELECT ref,name,role,hospital,reg_no,email,endorse,created_at FROM reviews WHERE status='pending';
UPDATE reviews SET status='verified', verified_at=datetime('now') WHERE ref='REV-0007';
UPDATE reviews SET status='rejected', admin_note='reason' WHERE ref='REV-0008';
```

## My Journey (`?diary`)

A private diary for a donor going through evaluation. After each visit, a five-step debrief records the date and place, which tests were done, what the team said, the next visit with its preparation tasks, and an optional private note. The page shows the next visit with a countdown, a prep checklist and questions to ask (saved stage questions plus your own). It also shows which evaluation tests you have recorded so far and a timeline of your visits.

**Papers:** each visit can hold photos or PDFs (forms, letters, appointment cards). They are stored in IndexedDB on the device, large photos are resized to 2000px, they are included in the backup file, and they are never added to family messages.

**Calendar:** the next visit can be added to the phone calendar (.ics) or Google Calendar, with a reminder the evening before, and a 7am reminder the day before to start a 24-hour urine collection when that prep is ticked.

**Update my family** writes a short or detailed message in English or BM from a logged visit. You can edit it, then send it with WhatsApp, the share sheet or copy. Private notes are never included.

**Privacy:** everything is stored in the browser (IndexedDB, with a localStorage fallback). Nothing is sent to a server. Users can save and restore a JSON backup. The site is installable as an app (`manifest.webmanifest`, `sw.js`, `icons/`). Installing matters on iPhone, because Safari can clear website data after 7 days of not using the site.
