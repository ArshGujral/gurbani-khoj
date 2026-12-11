import type { SourceId } from './db/types';

/** Names of each granth for the UI (the same names are stored in the database `sources` table). */
export const SOURCE_NAMES: Readonly<Record<SourceId, { short: string; full: string; pageWord: string }>> = {
  sggs: { short: 'SGGS', full: 'Sri Guru Granth Sahib Ji', pageWord: 'Ang' },
  dasamgranth: { short: 'Dasam', full: 'Sri Dasam Granth', pageWord: 'Page' },
  vaar: { short: 'Vaaran', full: 'Vaaran Bhai Gurdas Ji', pageWord: 'Vaar' },
  kabitbhaigurdasji: { short: 'Kabit', full: 'Kabit Savaiye Bhai Gurdas Ji', pageWord: 'Page' },
  prosebhainandlalji: { short: 'Nand Lal', full: 'Bhai Nand Lal Ji', pageWord: 'Page' },
  amritkirtan: { short: 'Amrit Kirtan', full: 'Amrit Kirtan', pageWord: 'Page' },
};

export function isSourceId(value: unknown): value is SourceId {
  return typeof value === 'string' && Object.hasOwn(SOURCE_NAMES, value);
}
