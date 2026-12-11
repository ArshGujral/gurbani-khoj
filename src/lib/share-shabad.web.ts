/** Website share: draws the shabad as a picture (Share Format "Image"), or shares the text. */
import type { ShareableShabad, ShareOutcome } from './share-shabad';

export type { ShareableShabad, ShareOutcome } from './share-shabad';

const WIDTH = 1080;
const PADDING = 72;
const GURBANI_PX = 52;
const CAPTION_PX = 30;
const LINE_GAP = 1.5;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      out.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) out.push(current);
  return out;
}

async function drawImage(shabad: ShareableShabad): Promise<Blob> {
  const useFont = shabad.fontFamily !== null;
  const lines = useFont ? shabad.fontLines : shabad.lines;
  // the app's own web fonts first; the system ones only if those failed to load
  const family = useFont ? `"${shabad.fontFamily}", sans-serif` : `"${shabad.unicodeFamily}", "Noto Sans Gurmukhi", "Noto Sans Devanagari", sans-serif`;
  await document.fonts.ready;

  const measure = document.createElement('canvas').getContext('2d');
  if (!measure) throw new Error('This browser cannot draw pictures');
  measure.font = `${GURBANI_PX}px ${family}`;
  const wrapped = lines.flatMap((l) => [...wrap(measure, l, WIDTH - PADDING * 2), '']);
  const height = PADDING * 2 + wrapped.length * GURBANI_PX * LINE_GAP + CAPTION_PX * 2;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = Math.ceil(height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot draw pictures');
  ctx.fillStyle = shabad.colors.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = shabad.colors.text;
  ctx.font = `${GURBANI_PX}px ${family}`;
  wrapped.forEach((line, i) => ctx.fillText(line, WIDTH / 2, PADDING + i * GURBANI_PX * LINE_GAP));
  ctx.fillStyle = shabad.colors.caption;
  ctx.font = `${CAPTION_PX}px sans-serif`;
  ctx.fillText(`— ${shabad.caption}`, WIDTH / 2, canvas.height - PADDING - CAPTION_PX);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make the picture'))), 'image/jpeg', 0.92));
}

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function shareShabad(shabad: ShareableShabad, asImage: boolean): Promise<ShareOutcome> {
  const text = `${shabad.lines.join('\n')}\n\n— ${shabad.caption}`;
  if (!asImage) {
    if (navigator.share) {
      await navigator.share({ text });
      return 'shared';
    }
    await navigator.clipboard.writeText(text);
    return 'copied';
  }
  const blob = await drawImage(shabad);
  const file = new File([blob], 'shabad.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return 'shared';
  }
  download(blob, 'shabad.jpg');
  return 'saved';
}
