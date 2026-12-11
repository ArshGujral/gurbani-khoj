/**
 * Everyone whose work this app shows. The translators were identified by matching samples of the
 * data against the ShabadOS database; see CREDITS.md for how each attribution was checked.
 */
export interface CreditGroup {
  title: string;
  items: { name: string; detail: string }[];
}

export const CREDITS: readonly CreditGroup[] = [
  {
    title: 'Data',
    items: [
      {
        name: 'Gurbani Searcher — Surinder Pal Singh',
        detail: 'All Gurbani text, translations, teekas, kosh, gutka, jantri and radio list come from the Gurbani Searcher app, used with his permission.',
      },
    ],
  },
  {
    title: 'Translations and teeka',
    items: [
      { name: 'Dr. Sant Singh Khalsa', detail: 'English translation of Sri Guru Granth Sahib Ji' },
      { name: 'Bhai Manmohan Singh', detail: 'Punjabi translation of Sri Guru Granth Sahib Ji' },
      { name: 'Prof. Sahib Singh', detail: 'Sri Guru Granth Sahib Darpan (Punjabi teeka: word meanings and meaning)' },
      { name: 'Faridkot Wala Teeka', detail: 'Punjabi teeka of Sri Guru Granth Sahib Ji' },
      { name: 'Hindi translation and teeka', detail: 'As included in Gurbani Searcher; the translator is not identified in the data' },
      { name: 'Dr. Surinder Singh Kohli', detail: 'English translation of Sri Dasam Granth' },
      { name: 'Bhai Jodh Singh', detail: 'English translation of Vaaran Bhai Gurdas Ji' },
      { name: 'Dr. Shamsher Singh Puri', detail: 'English translation of Kabit Savaiye Bhai Gurdas Ji' },
      { name: 'Prof. Pritpal Singh Bindra', detail: 'English translation of the writings of Bhai Nand Lal Ji' },
    ],
  },
  {
    title: 'Calendars',
    items: [
      { name: 'Shiromani Gurdwara Parbandhak Committee (SGPC)', detail: 'SGPC calendar and SGPC Nanakshahi calendar' },
      { name: 'Sikh Calendar (Jantri)', detail: 'Gurpurabs and historical dates as compiled in Gurbani Searcher' },
    ],
  },
  {
    title: 'Live kirtan streams',
    items: [
      {
        name: 'Gurdwaras and broadcasters',
        detail:
          'Streams are run by SGPC (Sri Harmandir Sahib), SikhNet, Akal Multimedia, AKJ Radio, Khalsa Panth (kpanth.net) and many Gurdwaras worldwide. Each channel belongs to its broadcaster.',
      },
    ],
  },
  {
    title: 'Fonts and tools',
    items: [
      {
        name: 'Classic Gurbani fonts',
        detail:
          'Amar Lipi, Anmol Lipi, Gurbani Lipi, Prabhki, Raaj, Raajaa, GHW Adhiapak, Gurbani Hindi, Amar Hindi and Apani Hindi, as bundled with Gurbani Searcher. Thanks to their designers; rights stay with them.',
      },
      { name: 'Home screen icons', detail: 'The dashboard icons of Gurbani Searcher, by Surinder Pal Singh' },
      { name: 'BaniDB (Khalis Foundation)', detail: "Today's Hukamnama from Sri Darbar Sahib, fetched from api.banidb.com" },
      { name: 'Noto Sans Gurmukhi and Noto Sans Devanagari', detail: 'Google, SIL Open Font License 1.1' },
      { name: 'ShabadOS database', detail: 'MIT licence; used only to verify text conversion and translator attribution' },
      { name: 'Expo and React Native', detail: 'MIT licence' },
    ],
  },
];
