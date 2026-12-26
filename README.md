# web-english

English practice at [english.joshuel.com.br](https://english.joshuel.com.br): read the Portuguese, say it in English, reveal the answer and its audio. Spaced repetition (FSRS, the algorithm Anki uses) brings each card back right before it would be forgotten. Also the Spoken English lessons: stories with their audio and PDF, blanks to fill, discussion questions and each lesson's expressions as cards.

The Spoken English material (texts, audio, PDFs) is by Vinayak K Ramachandran, published here with his permission.

## Architecture

```
browser (React, FSRS, PDF.js)  ── progress in localStorage, synced when signed in
   │
Cloudflare  ── DNS, WAF
   │
CloudFront  ── /*      → S3: the app, card audio, lessons (copy in the second region)
            └─ /api/*  → Lambda (api/): POST /api/login, /api/logout, GET /api/me,
                            GET /api/progress, PUT /api/progress/<card>,
                            GET /api/activity (answers per day, for the goal)
                            ├─ DynamoDB progress (deploy/data.hcl): user + card, the FSRS state
                            │  and every answer (log#<when>#<card>)
                            └─ SSM <SECRETS_PATH>/login: the sign-in (SecureString)
```

|         |                                                                                            |
| ------- | ------------------------------------------------------------------------------------------ |
| Runtime | `cloudfront` (`deploy/app.hcl`), with an `api` (pipelines `v2.9.0`)                        |
| Data    | `deploy/data.hcl`: the `progress` table, given to the API as `TABLE_PROGRESS`              |
| Deploy  | merge to `main` → `build-static`, then `deploy-app`: data, the site and its API, the files |

The home page's status line shows the week's goal: 5 days of 7 (Sunday to Saturday), a day counting when at least 5 cards are answered (about 5 minutes). The days come from the answers in this browser and, signed in, from every device's answers kept by the API.

Its main button is one short session (`/study?count=N`): what is left of today's 5 cards ("Resume review · 3 left" after stopping halfway), or 5 more once the day counts; the whole queue stays one click away ("Review all"). A short session stops after N answers and ends with a cue to write one sentence of your own with the cards just reviewed, which it lists.

The site is public: anyone can study, and progress stays in their browser. Syncing it between devices needs the sign-in, one user and password. The password is never in the repo or the bundle: `npm run set-login` asks for it, hashes it (scrypt) and stores `{ user, passwordHash, sessionKey }` as an SSM SecureString under the app's secrets path, which the function reads at run time. A sign-in gives a session cookie (HttpOnly, Secure, SameSite=Strict, 30 days) signed with `sessionKey`; running `set-login` again changes the password and ends every session. Writes keep the latest review of a card: an older one from another device gets 409.

```bash
aws sso login --sso-session jonomait
npm run set-login -- --prefix jonomait --environment production --profile <production profile>
```

## Content

Never edited by hand: `npm run content` builds it from its sources.

```bash
npm run content -- --quiz "<vault>/English/vocabulary-quiz.md" --spoken "<folder>/Spoken English" --quiz-range 1-178 --quiz-range 238-247
npx prettier --write src/content/cards.json src/content/lessons.json
```

| Source                                                                                                                                             | Becomes                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| The Obsidian quiz (`- [ ] N. <pt>` + a `Revelar` callout)                                                                                          | cards                                                                                   |
| The Spoken English folder (`<Title>.pdf`, `<Title>.mp3`; the "com emoção" recording is left out)                                                   | lessons, media copied to `public/lessons/`                                              |
| `content/spoken-english.json` (curated: the exercises' items with our translations, the stories' blanks, questions and vocabulary)                 | cards and lesson extras                                                                 |
| `content/classes/<date>.json` (my classes, reviewed from their recordings: fixes, pronunciation, what I missed, vocabulary)                        | the Classes section, its vocabulary as cards                                            |
| `content/videos/<slug>.json` (a talk: YouTube id and credit, the timed transcript, the part-by-part map, expressions and word glosses, vocabulary) | a video lesson with a tap-to-translate transcript, its vocabulary as cards              |
| `content/stories/<slug>.json` (a course lesson told in our own words: the summary, its credit, an optional word focus, questions, vocabulary)      | a story without PDF or audio; an example that is already a card is shared, not repeated |

In a class file, each fix (and each mispronounced word) may list the rules it breaks, in a few words: `"rules": ["to antes do verbo"]`. Every `grammar` fix needs one (a test checks it); a `word choice` fix gets one only when it breaks a rule (an article, a preposition), not when it's just a new word. A rule broken in 2 or more fixes, in any class, tags those fixes **⚠ Frequente · N×** on `/mistakes` (first in the list, with its own filter) and on the class's page. A class still to confirm (e.g. a transcript that doesn't say who spoke) has `"pending": true`: it stays off the site and out of that count until the flag is removed.

`content/grammar.json` is the exception: the app reads it as is, without `npm run content`. It holds the grammar concepts Preply says to practise, copied by hand from its "concept proficiency" page: each one's mastery (0–100), the rule in Portuguese, examples, the recent mistakes (said, better, why), the English of the site cards that practise it (`cards`, a test checks each one is a card) and the cards written for it (`newCards`: id, pt, en, note), which join the deck with the source `grammar:<slug>` and no recording (the id is the same hash of the English, a test checks it). They become `/grammar` (weakest first, with Preply's bands: needs practice up to 20, learning up to 50, good up to 80, learned) and `/grammar/<slug>`, whose review is `/study?concept=<slug>`: only those cards, none held back by the day's limit. To update it, change the numbers and add the new mistakes, and `updated`.

The quiz ranges select the published deck plus the current grammar cards. `content/quiz-overrides.json` keeps the site versions of two sentences that differ from the vault.

A card's id is a hash of its English: its recording is `public/audio/cards/<id>.mp3`. The ones still to record are listed in `audio-todo.csv` (id, English); after adding recordings, run `npm run content` again.

## Develop

```bash
npm ci
npm run dev        # http://localhost:5173 (no API: progress stays in the browser)
npm test           # site (jsdom) and API (node, tests/)
npm run lint && npm run typecheck && npm run build
```

Design system: the one of [joshuel.com.br](https://joshuel.com.br) (the Jonoma IT emblem: its black, its blue → violet → orange gradient), in `src/styles/`.
