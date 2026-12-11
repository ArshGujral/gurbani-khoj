# Product

<!-- impeccable:product-schema 1 -->

Facts marked *(inferred)* come from the project and conversation, not from a confirmed answer.
Correct them here when they are wrong.

## Platform

web

Built with Expo (React Native) and published as a website on GitHub Pages
(https://arshgujral.github.io/gurbani-khoj/). Its main use is as a home-screen web app on iPhone.
The same code can also build native apps.

## Users

- The owner and their family, on iPhone, where the original Android app "Gurbani Searcher" is not
  available. *(inferred)*
- Sikh sangat and seekers who want a free Gurbani search and reader, including people who read
  Gurbani in Hindi (Devanagari). *(inferred)*

Their main job: find a shabad fast from the first letters or words of a line they heard or remember,
then read it with its translations.

## Product Purpose

Gurbani Khoj is a Gurbani search and reading app with the same data and features as the Android app
Gurbani Searcher. It is used with that developer's permission, and every source is credited.

Main features:
- First-letter, word and Ang search across Sri Guru Granth Sahib, Dasam Granth, Vaaran Bhai Gurdas,
  Kabit Bhai Gurdas, Bhai Nand Lal's works and more.
- Shabad reading with Gurmukhi and Hindi script, transliteration, and English, Punjabi and Hindi
  translations.
- Sundar Gutka, Sehaj Paath, Hukumnama, Shabad Kosh and the calendar.
- Favorites with notes, tags, backup and restore, plus compiled hymns and search history.

Success means a shabad heard during kirtan or katha is found and opened within seconds, on a phone,
even with a weak connection. *(inferred)*

## Positioning

The original app's data, settings and features, rebuilt as an iPhone-friendly web app. It has the
built-in Gurmukhi/Hindi keyboard that Gurbani search depends on, and treats Hindi (Devanagari) as
first-class rather than an add-on.

## Operating Context

- Used on a phone held in one hand, often in a gurdwara or during kirtan or path, sometimes with poor
  signal. *(inferred)*
- Typing uses the app's own Gurmukhi/Hindi keyboard, which follows the classic Gurbani font key layout
  (for example, `rjqq` gives ਰਜਤਤ).
- Long, calm reading sessions for nitnem, Sehaj Paath and the Hukumnama. *(inferred)*

## Capabilities and Constraints

- The content database (sql.js-httpvfs, chunked) and an in-memory search index load in the browser.
  A service worker caches the site for offline and repeat use.
- User data (favorites, history, settings) stays on the device in browser storage. There are no
  accounts and no server.
- No subscriptions, licensing or billing. This is a free app.
- The original APK and its decompiled code are never published or copied into this repository.
- Terms used: Ang, shabad, granth, pangti, vishraam, larivaar, gutka, pothi (compiled hymns).

## Brand Commitments

- Name: **Gurbani Khoj**.
- Credits: Surinder Pal Singh (Gurbani Searcher) and every data source stay credited, on the
  Credits screen and in `CREDITS.md`.
- Respect for Gurbani: the text is never cropped, used as decoration or styled playfully. It is the
  most important thing on every screen it appears on. *(inferred)*

## Evidence on Hand

- The full content database and fonts from Gurbani Searcher, used with permission.
- No testimonials, user counts or reviews exist. Do not invent any.

## Product Principles

1. Gurbani first: the text and its readability come before any interface element.
2. Seconds to a shabad: search must stay instant and forgiving of mistakes.
3. Hindi readers are first-class users, not an afterthought.
4. Works offline, on a phone, in one hand.
5. Give credit, keep it free.

## Accessibility & Inclusion

- Gurmukhi and Hindi sizes and colours can be changed by the user, and text must stay readable at large
  sizes.
- Touch targets must suit typing on a phone in a hurry: about 44 px, and no dead gaps between keyboard
  keys.
