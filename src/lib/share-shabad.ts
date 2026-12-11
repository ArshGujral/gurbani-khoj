/** Shares a shabad as text (phones share the text through the system sheet). */
import { Share } from 'react-native';

export interface ShareableShabad {
  /** Lines as shown, in the reader's script. */
  lines: readonly string[];
  /** Lines in the ASCII font scheme, for drawing with the Gurbani font (used by the website's image share). */
  fontLines: readonly string[];
  fontFamily: string | null;
  /** Unicode font for `lines` when there is no classic font (Gurmukhi or Devanagari). */
  unicodeFamily: string;
  caption: string;
  colors: { background: string; text: string; caption: string };
}

/** How the shabad left the app: through the share sheet, copied, or saved as a file. */
export type ShareOutcome = 'shared' | 'copied' | 'saved';

export async function shareShabad(shabad: ShareableShabad, _asImage: boolean): Promise<ShareOutcome> {
  await Share.share({ message: `${shabad.lines.join('\n')}\n\n— ${shabad.caption}` });
  return 'shared';
}
