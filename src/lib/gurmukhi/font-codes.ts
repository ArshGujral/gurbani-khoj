/**
 * Where the classic Gurbani fonts disagree about the shared ASCII encoding.
 *
 * ੴ: in Amar Lipi, Gurbani Lipi, Raaj, Raajaa and GHW Adhiapak `<` alone draws the whole sign and
 * `>` draws something else (nothing, a khanda, or a second ੴ); Anmol and Prabhki need `<>`.
 */
const ONKAR_BY_FAMILY: Readonly<Record<string, string>> = {
  AmarLipi: '<',
  GurbaniLipi: '<',
  Raaj: '<',
  Raajaa: '<',
  GHWAdhiapak: '<',
  AnmolLipi: '<>',
  Prabhki: '<>',
};

/** The characters that draw ੴ in the given font family. */
export function onkarCode(family: string | null): string {
  return (family && ONKAR_BY_FAMILY[family]) || '<>';
}
