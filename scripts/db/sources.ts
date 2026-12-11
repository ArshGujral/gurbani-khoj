/** Catalogue of the granths in the dataset and how their exported fields map to columns. */

export type SourceId = 'sggs' | 'vaar' | 'dasamgranth' | 'kabitbhaigurdasji' | 'prosebhainandlalji' | 'amritkirtan';

export interface SourceInfo {
  id: SourceId;
  nameEn: string;
  namePa: string;
}

export const SOURCES: readonly SourceInfo[] = [
  { id: 'sggs', nameEn: 'Sri Guru Granth Sahib Ji', namePa: 'ਸ੍ਰੀ ਗੁਰੂ ਗ੍ਰੰਥ ਸਾਹਿਬ ਜੀ' },
  { id: 'dasamgranth', nameEn: 'Sri Dasam Granth', namePa: 'ਸ੍ਰੀ ਦਸਮ ਗ੍ਰੰਥ' },
  { id: 'vaar', nameEn: 'Vaaran Bhai Gurdas Ji', namePa: 'ਵਾਰਾਂ ਭਾਈ ਗੁਰਦਾਸ ਜੀ' },
  { id: 'kabitbhaigurdasji', nameEn: 'Kabit Savaiye Bhai Gurdas Ji', namePa: 'ਕਬਿੱਤ ਸਵੱਯੇ ਭਾਈ ਗੁਰਦਾਸ ਜੀ' },
  { id: 'prosebhainandlalji', nameEn: 'Bhai Nand Lal Ji', namePa: 'ਭਾਈ ਨੰਦ ਲਾਲ ਜੀ' },
  { id: 'amritkirtan', nameEn: 'Amrit Kirtan', namePa: 'ਅੰਮ੍ਰਿਤ ਕੀਰਤਨ' },
];

/** Exported fields that hold Gurmukhi/Punjabi in the ASCII font encoding. */
export const ASCII_GURMUKHI_FIELDS = new Set([
  'fieldDesGurmukhi',
  'fieldInitialLetters',
  'fieldDesPunjabiTrans',
  'fieldDesPunjabiTeekaShabadArth',
  'fieldDesPunjabiTeekaBhavArth',
  'fieldFaridkotTeeka',
  'fieldAuthor',
  'fieldRaag',
  'fieldBani',
  'fieldSubTopic',
  'fieldShabadName',
]);

/** Hindi fields use "~" where a comma belongs (an artefact of the original indexer). */
export const HINDI_FIELDS = new Set(['fieldHindiTranslation', 'fieldHindiTeekaShabadArth', 'fieldHindiTeekaBhavArth']);
