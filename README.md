# Gurbani Khoj

A Gurbani search and reading app for iOS and Android, built with Expo. It works fully offline.

**Private repository.** The content comes from the Gurbani Searcher app by Surinder Pal Singh,
used with his permission. See [CREDITS.md](CREDITS.md) before sharing this app or its data.

## Features

- **Search** Sri Guru Granth Sahib Ji, Sri Dasam Granth, Vaaran and Kabit Bhai Gurdas Ji,
  Bhai Nand Lal Ji and Amrit Kirtan:
  - by the first letter of each word (starts with / anywhere / exact)
  - by words, with fuzzy matching that ignores matras
  - by ang number
  - type in Gurmukhi, or in the ASCII font scheme (`rjq` = ਰਜਤ)
- **Shabad view** with English transliteration and every translation: English, Punjabi,
  Prof. Sahib Singh's teeka, Faridkot Teeka, Hindi translation and teeka
- **Gurbani in Hindi (Devanagari) script**, larivaar, coloured vishraam, adjustable text sizes
- **Read ang by ang**, or browse by raag, writer and bani
- **Nitnem and Gutka**: 30 banis
- **Gurbani Kosh**: 21,000 words with meanings and examples
- **Saved shabads** with notes and tags, plus export and import of a backup file
- **History** of searches and shabads
- **Jantri** of gurpurabs and SGPC / Nanakshahi dates
- **Live kirtan radio**, which keeps playing in the background
- Light, dark and system themes

## Development

```bash
npm install
npm run build:db   # builds assets/db/gurbani.db (about 157 MB) from data/
npm start          # Expo dev server; needs a development build, not Expo Go
npm test           # unit tests, plus database tests once build:db has run
npm run typecheck
npx expo lint
```

The database is not committed. EAS builds generate it in the `eas-build-post-install` step.
After changing `scripts/` or `data/`, bump `CONTENT_DB_VERSION` in
`src/providers/app-data.tsx` so installed apps replace their copy.

## Layout

| Path | Contents |
| --- | --- |
| `data/indexes/*.jsonl.gz` | Gurbani Searcher records, exported from its search indexes |
| `data/assets/` | Gutka text, jantri `.ics` files, radio channel list |
| `scripts/build-db.ts`, `scripts/db/` | build of the SQLite content database |
| `src/lib/gurmukhi/` | ASCII-font to Unicode, Devanagari and display helpers |
| `src/lib/search/`, `src/lib/db/` | search queries, content and user-data access |
| `src/app/` | screens (expo-router) |

User data (saved shabads, history and settings) lives in a separate `user.db` on the device,
so updating the content never touches it.
