# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

One Expo / React Native app that follows iOS conventions on iPhone and Android conventions on Android. The same code also ships as a website on GitHub Pages (`/gurbani-khoj`), which counts as web.

## Users

All four groups below are primary users:

- **Sangat finding a shabad.** Someone hears a line at the gurdwara or in kirtan and wants that shabad in seconds, usually by typing the first letter of each word.
- **Daily readers.** People doing Nitnem, Sehaj Paath, reading ang by ang, or checking today's Hukamnama, often at the same time every day.
- **Kirtanis, granthis and sevadars.** They pull up shabads quickly during a program and read the translations and teeka.
- **Students of Gurbani.** They study meanings through the teekas, the Gurbani Kosh, and browsing by raag, writer and bani.

## Product Purpose

Gurbani Khoj searches and displays Gurbani completely offline. It covers Sri Guru Granth Sahib Ji, Sri Dasam Granth, Vaaran and Kabit Bhai Gurdas Ji, Bhai Nand Lal Ji and Amrit Kirtan, with every translation and teeka. Success means anyone can find a shabad from a half-remembered line in seconds and read it comfortably, with or without a network.

## Positioning

- **Everything bundled and offline.** All granths, translations, teekas, the Kosh and the Gutka work with no connection.
- **Free, with no ads and no account.** The original app's billing, ads and tracking are left out.
- **The fastest first-letter search,** with a purpose-built Gurmukhi keyboard at the core.
- **A modern, calm interface** built on Gurbani Searcher's proven data and search behaviour.

## Operating Context

People use it in the gurdwara, during kirtan and programs, and in daily practice at home. Connectivity is often poor and the moment is often time-pressured: a line has just been sung. Reading sessions can be long, such as Sehaj Paath or Nitnem, sometimes with the screen kept awake and radio playing in the background.

## Capabilities and Constraints

- **Search by:** first letters (starts with, anywhere, exact), words with fuzzy matching that ignores matras, ang number, raag, writer and bani. Input can be Gurmukhi or the ASCII font scheme (`rjq` = ਰਜਤ).
- **Shabad view:** transliteration, English, Punjabi, Prof. Sahib Singh's teeka, Faridkot Teeka, and Hindi translation and teeka. Gurbani can also be shown in Devanagari, in larivaar, and with coloured vishraam.
- **Other features:** Nitnem and Gutka (30 banis), Sehaj Paath, Pothi, the Gurbani Kosh (about 21,000 words), saved shabads with notes, tags, export and import, history, Jantri, Hukamnama (BaniDB), live kirtan radio with background play, local audio, and light, dark and system themes.
- **Constraints:** the content database is about 157 MB and is built from `data/`. User data lives in a separate `user.db`. On the web, the database is read through sql.js-httpvfs. Gurbani and teeka text is converted from ASCII-font encoding to Unicode by original code in `src/lib/gurmukhi/`.
- **Terminology:** shabad, ang, bani, raag, teeka, vishraam, larivaar, Hukamnama, Sehaj Paath, Nitnem, Gutka, Pothi, Kosh, Jantri.

## Brand Commitments

- The name is **Gurbani Khoj**.
- The Gurbani text must be shown faithfully and with respect.
- Attribution in `CREDITS.md` is required. Content is used with Surinder Pal Singh's permission, and each translation stays the copyright of its translator.
- The home screen icons come from Gurbani Searcher.

## Evidence on Hand

- `data/` holds the full content, `CREDITS.md` records translator attribution, and `README.md` lists the features.
- There are no testimonials, user numbers, ratings or press. Do not invent any.

## Product Principles

1. **Speed to the shabad.** Every second between hearing a line and reading it counts.
2. **Reverence and calm.** The interface steps back and the Gurbani leads.
3. **Offline and free, always.** No network dependency for core use, and no ads, accounts or paywalls.
4. **Faithful and attributed.** The text is exact and every translator and source is credited.
5. **One app, native on each OS.** Behaviour follows iOS, Android and web conventions where each applies.

## Accessibility & Inclusion

- Readers can adjust text sizes separately for Gurbani, translations and Hindi, and can choose light, dark or system themes.
- Readers range from elderly sangat to children, so text must stay legible during long reading sessions.
- No formal standard has been set yet (open decision).
