import { Easing, Platform } from 'react-native';

import type { CourseId, Skill } from '@core/index';

/**
 * Design tokens, Parléo brand (owner's brand brief, 2026-12-10): crème grounds, midnight navy
 * structure, French blue for actions, Cocorico red (Coco's comb) as a sparing accent, gold and mint for
 * rewards. Every text/background pair used in the UI meets WCAG AA (4.5:1 for text, 3:1 for input
 * borders and meaningful graphics). Checked with the WCAG relative-luminance formula, 2026-12-10.
 */
export const brand = {
  navy: '#172D4C',
  blue: '#315CBA',
  red: '#E94B4B',
  cream: '#FFF8EF',
  gold: '#F4C95D',
  mint: '#B9DCCB',
} as const;

export const colors = {
  bg: brand.cream,
  card: '#FFFFFF',
  /** Quiet surface: segmented track, examiner bubble, accent keys. */
  surfaceAlt: '#F6EEDD',
  text: '#1F2A44',
  /** Headings and structure. */
  heading: brand.navy,
  muted: '#4B5563',
  /** Placeholders and tertiary text (4.8:1 on white, 5.1:1 on crème). */
  subtle: '#626A78',
  border: '#EFE5D3',
  /** Input outlines and focus-adjacent borders (3.4:1 on white). */
  borderStrong: '#8E8A80',
  primary: brand.blue,
  primaryPressed: '#284C9C',
  primaryText: '#FFFFFF',
  primarySoft: '#EEF2FB',
  accent: brand.red,
  success: '#047857',
  successSoft: '#E3F4EC',
  warning: '#9A5B00',
  warningSoft: '#FFF1D6',
  danger: '#C42531',
  dangerSoft: '#FDE8E9',
  examiner: '#FFFFFF',
  learner: '#284C9C',
  learnerText: '#FFFFFF',
  learnerMuted: '#E0E9FF',
  backdrop: 'rgba(23, 45, 76, 0.45)',
} as const;

/**
 * One colour per skill, from the brand boards' feature tiles.
 * line: graphics on the navy route card (3:1+). text: AA text on white, crème and soft.
 * soft: tinted tile. fill / onFill: AA button pair.
 */
export const skillColors: Record<Skill, { line: string; text: string; soft: string; fill: string; onFill: string }> = {
  EO: { line: '#E94B4B', text: '#C42531', soft: '#FDE8E9', fill: '#D62839', onFill: '#FFFFFF' },
  EE: { line: '#9B87FF', text: '#5B3FD9', soft: '#EFEBFF', fill: '#6A4AE8', onFill: '#FFFFFF' },
  CE: { line: '#F4C95D', text: '#8A5A00', soft: '#FFF4D6', fill: '#F4C95D', onFill: brand.navy },
  CO: { line: '#38BDF8', text: '#0369A1', soft: '#E3F4FF', fill: '#0369A1', onFill: '#FFFFFF' },
};

/** V2: one colour per course (Japanese red, Spain gold, Quran green). Same AA pairs as skills. */
export const courseColors: Record<CourseId, { line: string; text: string; soft: string; fill: string; onFill: string }> = {
  ja: skillColors.EO,
  es: skillColors.CE,
  'ar-quran': { line: '#34D399', text: '#047857', soft: '#E3F4EC', fill: '#047857', onFill: '#FFFFFF' },
};

/** The navy route card on Home. */
export const ink = {
  bg: brand.navy,
  text: '#FFFFFF',
  /** 7.9:1 on ink.bg. */
  muted: '#B8C4DE',
  /** Stretch of a line not yet travelled. */
  track: 'rgba(255, 255, 255, 0.18)',
} as const;

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
/** Brand: rounded cards (20) and buttons (12). */
export const radius = { sm: 8, md: 12, lg: 20, xl: 24, pill: 999 } as const;

/** Soft, warm, offset shadows for raised surfaces. */
export const shadow = {
  card: '0 1px 2px rgba(23, 45, 76, 0.05), 0 6px 18px rgba(23, 45, 76, 0.07)',
  raised: '0 2px 4px rgba(23, 45, 76, 0.08), 0 14px 30px rgba(23, 45, 76, 0.16)',
} as const;

/** Type scale (sp). Body is 16 for long French reading; labels 14; captions 12. */
export const font = { caption: 12, small: 14, body: 16, large: 19, title: 28, hero: 34 } as const;
export const lineHeight = { caption: 16, small: 20, body: 24, large: 25, title: 34, hero: 40 } as const;

/**
 * Brand type: Nunito (rounded, friendly) for headings and buttons, Inter for reading text.
 * Both SIL OFL 1.1, loaded in the root layout. Android ignores fontWeight for custom fonts, so
 * each weight is its own family: spread `...weight.semibold` into a style instead of fontWeight.
 */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  heading: 'Nunito_700Bold',
  bold: 'Nunito_800ExtraBold',
} as const;
export const weight = {
  regular: { fontFamily: fonts.regular },
  medium: { fontFamily: fonts.medium },
  semibold: { fontFamily: fonts.semibold },
  /** Nunito Bold: card titles, buttons, tab labels. */
  heading: { fontFamily: fonts.heading },
  /** Nunito ExtraBold: screen titles and big numbers. */
  bold: { fontFamily: fonts.bold },
} as const;

/** Minimum touch target (Material 48 dp; WCAG 2.5.8 asks 24, we keep 44+). */
export const TOUCH = 44;

/** Motion: short, ease-out, only for feedback and state changes. */
export const motion = {
  press: 120,
  enter: 220,
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  /** Native driver is not available on web. */
  native: Platform.OS !== 'web',
} as const;

/** Width at which we switch to side-by-side panels (tablet / desktop web). */
export const WIDE_BREAKPOINT = 900;
/** Comfortable reading width for single-column screens on wide layouts. */
export const CONTENT_MAX = 880;
