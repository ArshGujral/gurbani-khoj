/**
 * Line icons for the home tiles, drawn for the frosted look: thin rounded strokes in the text colour
 * with one kesri accent each. All share a 24×24 grid and a 1.5 stroke.
 */
import type { ReactElement } from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

export type TileIconName =
  | 'sggs'
  | 'sunder_gutka'
  | 'sehaj_paath'
  | 'dasam'
  | 'akal_ustat'
  | 'zafarnama'
  | 'vaaran'
  | 'kabit'
  | 'gazals'
  | 'ganjnama'
  | 'zindageenama'
  | 'rahitnama'
  | 'tankhanama'
  | 'search'
  | 'favorites'
  | 'backup'
  | 'restore'
  | 'hukumnama'
  | 'kosh'
  | 'calendar'
  | 'compiled'
  | 'live_kirtan'
  | 'radio'
  | 'local_audio'
  | 'videos'
  | 'settings'
  | 'help';

interface Ink {
  /** Main strokes. */
  s: string;
  /** The one accent. */
  a: string;
}

const STROKE = 1.5;

/** An open book seen from above, used by several granth icons. */
const openBook = (s: string) => (
  <>
    <Path d="M12 6.5C10 5 7 4.5 3.5 5v12.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z" stroke={s} />
    <Line x1={12} y1={6.5} x2={12} y2={19} stroke={s} />
  </>
);

const ICONS: Record<TileIconName, (ink: Ink) => ReactElement> = {
  // Sri Guru Granth Sahib: the open Granth on a manji, a kesri canopy line above
  sggs: ({ s, a }) => (
    <>
      <Path d="M5 4.5c2.5-1.3 11.5-1.3 14 0" stroke={a} />
      <Path d="M12 9c-1.8-1.2-4.6-1.6-7.5-1.2v8.4c2.9-.4 5.7 0 7.5 1.2 1.8-1.2 4.6-1.6 7.5-1.2V7.8C16.6 7.4 13.8 7.8 12 9Z" stroke={s} />
      <Line x1={12} y1={9} x2={12} y2={17.4} stroke={s} />
      <Path d="M3.5 20.5h17M6.5 20.5v-2.5M17.5 20.5v-2.5" stroke={s} />
    </>
  ),
  // Sunder Gutka: a small bound gutka with a ribbon
  sunder_gutka: ({ s, a }) => (
    <>
      <Rect x={6} y={3.5} width={12} height={17} rx={2} stroke={s} />
      <Line x1={9} y1={3.5} x2={9} y2={20.5} stroke={s} />
      <Path d="M14 3.5v6l1.5-1.2 1.5 1.2v-6" stroke={a} />
    </>
  ),
  // Sehaj Paath: an open book with a progress arc
  sehaj_paath: ({ s, a }) => (
    <>
      {openBook(s)}
      <Path d="M15 21.5a4 4 0 0 0 4-4" stroke={a} />
    </>
  ),
  // Sri Dasam Granth: closed granth with a khanda-like blade
  dasam: ({ s, a }) => (
    <>
      <Rect x={4.5} y={4} width={13} height={16.5} rx={2} stroke={s} />
      <Line x1={7.5} y1={4} x2={7.5} y2={20.5} stroke={s} />
      <Path d="M19.5 3v12.5M18 13.5h3M19.5 15.5v3.5" stroke={a} />
    </>
  ),
  // Akal Ustat: praise of the Timeless, a sun with rays
  akal_ustat: ({ s, a }) => (
    <>
      <Circle cx={12} cy={12} r={4} stroke={a} />
      <Path
        d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"
        stroke={s}
      />
    </>
  ),
  // Zafarnama: a letter with a seal
  zafarnama: ({ s, a }) => (
    <>
      <Rect x={3.5} y={6} width={17} height={12.5} rx={2} stroke={s} />
      <Path d="M3.5 7.5 12 13l8.5-5.5" stroke={s} />
      <Circle cx={12} cy={15.5} r={1.6} stroke={a} />
    </>
  ),
  // Varan Bhai Gurdas Ji: a page and a quill
  vaaran: ({ s, a }) => (
    <>
      <Path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5" stroke={s} />
      <Path d="M8 12h5M8 15h6" stroke={s} />
      <Path d="M21 3c-3.5.5-6.5 3-7.5 6.5l1.5 1c2.5-1.5 5-4 6-7.5Z" stroke={a} />
    </>
  ),
  // Kabit: lines of verse of different lengths
  kabit: ({ s, a }) => (
    <>
      <Rect x={4} y={3.5} width={16} height={17} rx={2.5} stroke={s} />
      <Path d="M7.5 8h9M7.5 11.5h6M7.5 15h9" stroke={s} />
      <Circle cx={16.5} cy={11.5} r={0.9} stroke={a} />
    </>
  ),
  // Gazals: a single flower
  gazals: ({ s, a }) => (
    <>
      <Path d="M12 11c-2.5 0-4-1.8-4-4 1.5 0 2.5.5 4 2 1.5-1.5 2.5-2 4-2 0 2.2-1.5 4-4 4Z" stroke={a} />
      <Path d="M12 11v9.5M12 16c-1.5-1.8-3.5-2.2-5-1.5 1 1.8 3 2.5 5 1.5ZM12 17.5c1.5-1.8 3.5-2.2 5-1.5-1 1.8-3 2.5-5 1.5Z" stroke={s} />
    </>
  ),
  // Ganjnama: a treasure, a cut gem
  ganjnama: ({ s, a }) => (
    <>
      <Path d="M7 4.5h10l3.5 5L12 20 3.5 9.5 7 4.5Z" stroke={s} />
      <Path d="M3.5 9.5h17M9.5 4.5 8 9.5l4 10.5 4-10.5-1.5-5" stroke={s} />
      <Line x1={10.5} y1={7} x2={13.5} y2={7} stroke={a} />
    </>
  ),
  // Zindageenama: a growing sprout
  zindageenama: ({ s, a }) => (
    <>
      <Path d="M12 20.5V11" stroke={s} />
      <Path d="M12 13c0-3.5-2.5-6-6.5-6 0 3.5 2.5 6 6.5 6Z" stroke={s} />
      <Path d="M12 11c0-3.5 2.5-6.5 6.5-6.5 0 3.8-2.5 6.5-6.5 6.5Z" stroke={a} />
      <Path d="M7.5 20.5h9" stroke={s} />
    </>
  ),
  // Rahitnama: a code of conduct, a checklist
  rahitnama: ({ s, a }) => (
    <>
      <Rect x={4.5} y={3.5} width={15} height={17} rx={2.5} stroke={s} />
      <Path d="M8 8.5l1.2 1.2L11.5 7.5" stroke={a} />
      <Path d="M13.5 8.5h3M8 13l1.2 1.2 2.3-2.2M13.5 13h3M8 17h8.5" stroke={s} />
    </>
  ),
  // Tankhanama: justice, a balance
  tankhanama: ({ s, a }) => (
    <>
      <Path d="M12 4v16M8 20h8M5 7h14" stroke={s} />
      <Path d="M5 7 2.5 13h5L5 7ZM19 7l-2.5 6h5L19 7Z" stroke={s} />
      <Circle cx={12} cy={4} r={1} stroke={a} />
    </>
  ),
  search: ({ s, a }) => (
    <>
      <Circle cx={10.5} cy={10.5} r={6} stroke={s} />
      <Path d="M15 15l5 5" stroke={a} />
    </>
  ),
  favorites: ({ a }) => <Path d="M12 20s-7.5-4.6-7.5-10A4 4 0 0 1 12 7.5 4 4 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" stroke={a} />,
  backup: ({ s, a }) => (
    <>
      <Path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.5A3.8 3.8 0 0 1 17.5 18.5" stroke={s} />
      <Path d="M12 20.5v-8M9 15l3-3 3 3" stroke={a} />
    </>
  ),
  restore: ({ s, a }) => (
    <>
      <Path d="M7 16.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.5A3.8 3.8 0 0 1 17.5 16.5" stroke={s} />
      <Path d="M12 11.5v9M9 17.5l3 3 3-3" stroke={a} />
    </>
  ),
  // Hukumnama: the order of the day, read at dawn
  hukumnama: ({ s, a }) => (
    <>
      <Path d="M7.5 16a4.5 4.5 0 0 1 9 0" stroke={a} />
      <Path d="M3 16h18M6 19.5h12M12 6.5V9M5.2 9.2l1.6 1.6M18.8 9.2l-1.6 1.6" stroke={s} />
    </>
  ),
  // Shabad Kosh: a dictionary, a book with a letter mark
  kosh: ({ s, a }) => (
    <>
      <Path d="M5 5.5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2v-15Z" stroke={s} />
      <Path d="M5 20.5a2 2 0 0 1 2-2h12v2H7" stroke={s} />
      <Path d="M10 13l2-6 2 6M10.7 11h2.6" stroke={a} />
    </>
  ),
  calendar: ({ s, a }) => (
    <>
      <Rect x={3.5} y={5} width={17} height={15.5} rx={2.5} stroke={s} />
      <Path d="M3.5 10h17M8 3v4M16 3v4" stroke={s} />
      <Circle cx={15.5} cy={15} r={1.4} stroke={a} />
    </>
  ),
  // Compiled Hymns: pages gathered together
  compiled: ({ s, a }) => (
    <>
      <Rect x={7} y={3.5} width={13} height={14} rx={2} stroke={s} />
      <Path d="M17 20.5H6a2 2 0 0 1-2-2V7" stroke={s} />
      <Path d="M10.5 8h6M10.5 11h4" stroke={a} />
    </>
  ),
  // Live Kirtan: a live broadcast
  live_kirtan: ({ s, a }) => (
    <>
      <Circle cx={12} cy={12} r={2} stroke={a} />
      <Path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8" stroke={s} />
    </>
  ),
  radio: ({ s, a }) => (
    <>
      <Rect x={3.5} y={8} width={17} height={12} rx={2.5} stroke={s} />
      <Path d="M7 8l9-4.5" stroke={s} />
      <Circle cx={15.5} cy={14} r={2.5} stroke={a} />
      <Path d="M6.5 12h4M6.5 15h4" stroke={s} />
    </>
  ),
  local_audio: ({ s, a }) => (
    <>
      <Path d="M9 17.5V5.5l10-2v12" stroke={s} />
      <Circle cx={6.5} cy={17.5} r={2.5} stroke={s} />
      <Circle cx={16.5} cy={15.5} r={2.5} stroke={a} />
    </>
  ),
  videos: ({ s, a }) => (
    <>
      <Rect x={3} y={5.5} width={18} height={13} rx={3} stroke={s} />
      <Path d="M10.5 9.5v5l4-2.5-4-2.5Z" stroke={a} />
    </>
  ),
  settings: ({ s, a }) => (
    <>
      <Path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke={s} />
      <Circle cx={15} cy={7} r={2} stroke={a} />
      <Circle cx={9} cy={17} r={2} stroke={s} />
    </>
  ),
  help: ({ s, a }) => (
    <>
      <Circle cx={12} cy={12} r={8.5} stroke={s} />
      <Path d="M9.8 9.7a2.3 2.3 0 1 1 3.4 2c-.8.5-1.2 1-1.2 1.8" stroke={s} />
      <Circle cx={12} cy={16.6} r={0.5} stroke={a} />
    </>
  ),
};

/** Small line icons for actions (shabad header, search bar, keyboard). The heart fills when `isFilled`. */
export type ActionIconName =
  | 'share'
  | 'add'
  | 'heart'
  | 'search'
  | 'delete'
  | 'shift'
  | 'hide'
  | 'keyboard'
  | 'close'
  | 'align-left'
  | 'align-center'
  | 'align-right';

const ACTION_PATHS: Readonly<Record<Exclude<ActionIconName, 'heart'>, readonly string[]>> = {
  share: ['M12 15V4M8 7.5 12 3.5l4 4', 'M7 11H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 11h-1'],
  add: ['M12 5v14M5 12h14'],
  search: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z', 'm15.3 15.3 4.7 4.7'],
  delete: ['M9 5h10.5A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5H9l-6-7 6-7Z', 'm12 9.5 5 5M17 9.5l-5 5'],
  shift: ['M12 4 4 12.5h4.5V20h7v-7.5H20L12 4Z'],
  hide: ['M4 7.5h16M6 11.5h12', 'm8.5 16 3.5 3.5 3.5-3.5'],
  keyboard: ['M4 6.5h16A1.5 1.5 0 0 1 21.5 8v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 16V8A1.5 1.5 0 0 1 4 6.5Z', 'M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M8 14h8'],
  close: ['M6.5 6.5l11 11M17.5 6.5l-11 11'],
  // text alignment, as in a word processor: long and short lines against the left, middle or right
  'align-left': ['M4 6h16M4 10h10M4 14h16M4 18h10'],
  'align-center': ['M4 6h16M7 10h10M4 14h16M7 18h10'],
  'align-right': ['M4 6h16M10 10h10M4 14h16M10 18h10'],
};

export function ActionIcon({
  name,
  isFilled = false,
  size = 22,
  color,
}: {
  name: ActionIconName;
  isFilled?: boolean;
  size?: number;
  /** Stroke colour; the theme text colour by default. */
  color?: string;
}) {
  const theme = useTheme();
  const stroke = color ?? theme.text;
  const a = theme.accent;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {name === 'heart' ? (
        <Path d="M12 20s-7.5-4.6-7.5-10A4 4 0 0 1 12 7.5 4 4 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" stroke={a} fill={isFilled ? a : 'none'} />
      ) : (
        ACTION_PATHS[name].map((d) => <Path key={d} d={d} stroke={stroke} />)
      )}
    </Svg>
  );
}

export function TileIcon({ name, size = 34 }: { name: TileIconName; size?: number }) {
  const theme = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]({ s: theme.text, a: theme.accent })}
    </Svg>
  );
}
