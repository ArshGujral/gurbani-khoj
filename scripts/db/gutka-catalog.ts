/** Display names and grouping for the bundled gutka (prayer book) files. */

export interface GutkaBani {
  file: string;
  nameEn: string;
  namePa: string;
  nitnem: boolean;
}

export const GUTKA_BANIS: readonly GutkaBani[] = [
  { file: 'japjiSahib.txt', nameEn: 'Japji Sahib', namePa: 'ਜਪੁਜੀ ਸਾਹਿਬ', nitnem: true },
  { file: 'jaapSahib.txt', nameEn: 'Jaap Sahib', namePa: 'ਜਾਪੁ ਸਾਹਿਬ', nitnem: true },
  { file: 'tavPrasadSvayeae.txt', nameEn: 'Tav Prasad Savaiye', namePa: 'ਤ੍ਵ ਪ੍ਰਸਾਦਿ ਸਵਯੇ', nitnem: true },
  { file: 'tavPrasadSvayeaeDeenan.txt', nameEn: 'Tav Prasad Savaiye (Deenan Ki)', namePa: 'ਤ੍ਵ ਪ੍ਰਸਾਦਿ ਸਵਯੇ (ਦੀਨਨ ਕੀ)', nitnem: false },
  { file: 'kabyo_bach_baynti.txt', nameEn: 'Benti Chaupai Sahib', namePa: 'ਬੇਨਤੀ ਚੌਪਈ ਸਾਹਿਬ', nitnem: true },
  { file: 'kabyo_bach_baynti_long_format.txt', nameEn: 'Benti Chaupai Sahib (long)', namePa: 'ਬੇਨਤੀ ਚੌਪਈ ਸਾਹਿਬ (ਵੱਡੀ)', nitnem: false },
  { file: 'anandSahib.txt', nameEn: 'Anand Sahib', namePa: 'ਅਨੰਦੁ ਸਾਹਿਬ', nitnem: true },
  { file: 'anandSahibLongFormat.txt', nameEn: 'Anand Sahib (6 Pauris)', namePa: 'ਅਨੰਦੁ ਸਾਹਿਬ (੬ ਪਉੜੀਆਂ)', nitnem: false },
  { file: 'rehraasSahib.txt', nameEn: 'Rehras Sahib', namePa: 'ਰਹਰਾਸਿ ਸਾਹਿਬ', nitnem: true },
  { file: 'rehraasSahibLongFormat.txt', nameEn: 'Rehras Sahib (long)', namePa: 'ਰਹਰਾਸਿ ਸਾਹਿਬ (ਵੱਡੀ)', nitnem: false },
  { file: 'sohilaSahib.txt', nameEn: 'Kirtan Sohila', namePa: 'ਕੀਰਤਨ ਸੋਹਿਲਾ', nitnem: true },
  { file: 'ardas.txt', nameEn: 'Ardas', namePa: 'ਅਰਦਾਸ', nitnem: true },
  { file: 'sukhmaniSahib.txt', nameEn: 'Sukhmani Sahib', namePa: 'ਸੁਖਮਨੀ ਸਾਹਿਬ', nitnem: false },
  { file: 'asaDiVaar.txt', nameEn: 'Asa Di Vaar', namePa: 'ਆਸਾ ਦੀ ਵਾਰ', nitnem: false },
  { file: 'shabadHazare.txt', nameEn: 'Shabad Hazare', namePa: 'ਸ਼ਬਦ ਹਜ਼ਾਰੇ', nitnem: false },
  { file: 'shabadHazarePathshai10.txt', nameEn: 'Shabad Hazare Patshahi 10', namePa: 'ਸ਼ਬਦ ਹਜ਼ਾਰੇ ਪਾਤਿਸ਼ਾਹੀ ੧੦', nitnem: false },
  { file: 'dukhBhanjniSahib.txt', nameEn: 'Dukh Bhanjani Sahib', namePa: 'ਦੁਖ ਭੰਜਨੀ ਸਾਹਿਬ', nitnem: false },
  { file: 'baavanAkhree.txt', nameEn: 'Bavan Akhri', namePa: 'ਬਾਵਨ ਅਖਰੀ', nitnem: false },
  { file: 'baraahMaah.txt', nameEn: 'Barah Maha', namePa: 'ਬਾਰਹ ਮਾਹਾ', nitnem: false },
  { file: 'dhakaneeOankaar.txt', nameEn: 'Dakhni Oankar', namePa: 'ਦਖਣੀ ਓਅੰਕਾਰੁ', nitnem: false },
  { file: 'sidhGosht.txt', nameEn: 'Sidh Gosht', namePa: 'ਸਿਧ ਗੋਸਟਿ', nitnem: false },
  { file: 'ramkaliSadh.txt', nameEn: 'Ramkali Sadd', namePa: 'ਰਾਮਕਲੀ ਸਦੁ', nitnem: false },
  { file: 'ramkaliKiVaarRaiBlawandAndSatte.txt', nameEn: 'Ramkali Ki Vaar (Satta Balwand)', namePa: 'ਰਾਮਕਲੀ ਕੀ ਵਾਰ (ਸਤਾ ਬਲਵੰਡ)', nitnem: false },
  { file: 'sukhmanaSahib.txt', nameEn: 'Sukhmana Sahib', namePa: 'ਸੁਖਮਨਾ ਸਾਹਿਬ', nitnem: false },
  { file: 'salokMehallaNauva.txt', nameEn: 'Salok Mahalla 9', namePa: 'ਸਲੋਕ ਮਹਲਾ ੯', nitnem: false },
  { file: 'salokKabeerJee.txt', nameEn: 'Salok Bhagat Kabir Ji', namePa: 'ਸਲੋਕ ਭਗਤ ਕਬੀਰ ਜੀ', nitnem: false },
  { file: 'salokFareedJee.txt', nameEn: 'Salok Sheikh Farid Ji', namePa: 'ਸਲੋਕ ਸੇਖ ਫਰੀਦ ਜੀ', nitnem: false },
  { file: 'salokSehskrithee.txt', nameEn: 'Salok Sehskriti', namePa: 'ਸਲੋਕ ਸਹਸਕ੍ਰਿਤੀ', nitnem: false },
  { file: 'aartee.txt', nameEn: 'Aarti', namePa: 'ਆਰਤੀ', nitnem: false },
  { file: 'lavaa.txt', nameEn: 'Lavan (Anand Karaj)', namePa: 'ਲਾਵਾਂ (ਅਨੰਦ ਕਾਰਜ)', nitnem: false },
];
