import { Easing, Platform } from 'react-native';

/**
 * Design tokens. Every text/background pair used in the UI meets WCAG AA (4.5:1 for text,
 * 3:1 for borders of inputs). Checked with the WCAG relative-luminance formula, 2026-12-10.
 */
export const colors = {
  bg: '#F4F6F9',
  card: '#FFFFFF',
  /** Quiet surface: segmented track, examiner bubble, accent keys. */
  surfaceAlt: '#EDF0F4',
  text: '#121826',
  muted: '#525D6E',
  /** Placeholders and tertiary text (4.7:1 on white). */
  subtle: '#6A7485',
  border: '#E1E5EB',
  /** Input outlines and focus-adjacent borders (3:1 on white). */
  borderStrong: '#848E9F',
  primary: '#2350B5',
  primaryPressed: '#1B3F92',
  primaryText: '#FFFFFF',
  primarySoft: '#E8EEFB',
  success: '#126B42',
  successSoft: '#E2F3E9',
  warning: '#8A4F00',
  warningSoft: '#FCEFD8',
  danger: '#B3261E',
  dangerSoft: '#FCE9E7',
  examiner: '#FFFFFF',
  learner: '#2350B5',
  learnerText: '#FFFFFF',
  learnerMuted: '#D6E0F7',
  backdrop: 'rgba(18, 24, 38, 0.4)',
} as const;

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

/** Type scale (sp). Body is 16 for long French reading; labels 14; captions 12. */
export const font = { caption: 12, small: 14, body: 16, large: 18, title: 24, hero: 30 } as const;
export const lineHeight = { caption: 16, small: 20, body: 24, large: 27, title: 30, hero: 36 } as const;
export const weight = { regular: '400', medium: '500', semibold: '600', bold: '700' } as const;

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
