# Credits

Gurbani Khoj shows the work of many people. Thank you to all of them.

## Data

All Gurbani text, translations, teekas, the Gurbani Kosh, Gutka banis, jantri calendars and the
live-kirtan channel list come from the **Gurbani Searcher** app by **Surinder Pal Singh**
(`com.search.gurbani.ui`), used with his permission. The original files are kept in `data/`.

## Translations and teeka

The data files do not name translators. Each one was identified by comparing samples with the
[ShabadOS database](https://github.com/shabados/database) (MIT licence):

| Text | Translation / teeka | Match in sample |
| --- | --- | --- |
| Sri Guru Granth Sahib Ji | English: Dr. Sant Singh Khalsa | 393 / 400 lines |
| Sri Guru Granth Sahib Ji | Punjabi: Bhai Manmohan Singh | matched |
| Sri Guru Granth Sahib Ji | Punjabi teeka (word meanings and meaning): Prof. Sahib Singh, *Sri Guru Granth Sahib Darpan* | matched |
| Sri Guru Granth Sahib Ji | Faridkot Wala Teeka | matched |
| Sri Guru Granth Sahib Ji | Hindi translation and Hindi teeka | **translator not identified** |
| Sri Dasam Granth | English: Dr. Surinder Singh Kohli | 141 / 300 lines |
| Vaaran Bhai Gurdas Ji | English: Bhai Jodh Singh | 298 / 300 lines |
| Kabit Savaiye Bhai Gurdas Ji | English: Dr. Shamsher Singh Puri | 300 / 300 lines |
| Bhai Nand Lal Ji | English: Prof. Pritpal Singh Bindra | 134 / 300 lines |

Each translation and teeka remains the copyright of its translator or publisher. They are included
here with attribution, as distributed in Gurbani Searcher. If you hold the rights to one of them and
want it credited differently or removed, please open an issue.

## Calendars

- Shiromani Gurdwara Parbandhak Committee (SGPC): SGPC calendar and SGPC Nanakshahi calendar
- Sikh Calendar (Jantri), as compiled in Gurbani Searcher

Dated events in these calendars run up to 2025; yearly gurpurabs repeat every year.

## Live kirtan

Each stream belongs to its broadcaster: SGPC (Sri Harmandir Sahib), SikhNet, Akal Multimedia,
AKJ Radio, Khalsa Panth (kpanth.net) and many Gurdwaras around the world, hosted on services
such as Zeno.fm, Voscast and Shoutcast.

## Fonts and software

- Classic Gurbani fonts bundled with Gurbani Searcher: Amar Lipi, Anmol Lipi, Gurbani Lipi, Prabhki, Raaj, Raajaa, GHW Adhiapak, Gurbani Hindi, Amar Hindi and Apani Hindi. Thanks to their designers; rights stay with them.
- Home screen icons from Gurbani Searcher, by Surinder Pal Singh
- Today's Hukamnama: BaniDB by the Khalis Foundation (api.banidb.com)
- Noto Sans Gurmukhi and Noto Sans Devanagari by Google (SIL Open Font License 1.1)
- Expo, React Native and expo-router (MIT)
- GSAP (GreenSock standard licence)
- ShabadOS database (MIT), used only to check text conversion and translator attribution

The Gurmukhi ASCII-to-Unicode and Devanagari converters in `src/lib/gurmukhi/` are original code.
