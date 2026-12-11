/** WCAG contrast between colours, including translucent rgba() layered over a solid background. */

type Rgb = readonly [number, number, number];

const HEX = /^#([0-9a-f]{6})$/i;
const RGBA = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;

function parse(colour: string): { rgb: Rgb; alpha: number } {
  const hex = HEX.exec(colour.trim());
  if (hex) {
    const n = Number.parseInt(hex[1], 16);
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], alpha: 1 };
  }
  const rgba = RGBA.exec(colour.trim());
  if (rgba) return { rgb: [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])], alpha: rgba[4] === undefined ? 1 : Number(rgba[4]) };
  throw new Error(`Unsupported colour: ${colour}`);
}

/** The solid colour seen when `top` (possibly translucent) lies over the solid `bottom`. */
export function composite(top: string, bottom: string): Rgb {
  const t = parse(top);
  const b = parse(bottom).rgb;
  return [0, 1, 2].map((i) => t.rgb[i] * t.alpha + b[i] * (1 - t.alpha)) as unknown as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Contrast ratio (1–21) of text colour `fg` on `bg`; translucent `bg` is first laid over `base`. */
export function contrast(fg: string, bg: string, base = bg): number {
  const background = composite(bg, base);
  const foreground = composite(fg, `rgb(${background.join(',')})`);
  const [hi, lo] = [luminance(foreground), luminance(background)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Rough perceptual distance between two solid colours (0–441); used to keep script colours apart. */
export function colourDistance(a: string, b: string): number {
  const x = parse(a).rgb;
  const y = parse(b).rgb;
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
