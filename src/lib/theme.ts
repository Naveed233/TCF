export const colors = {
  bg: '#F6F7FB',
  card: '#FFFFFF',
  text: '#14213D',
  muted: '#5B6478',
  border: '#E3E6EE',
  primary: '#2B59C3',
  primaryText: '#FFFFFF',
  primarySoft: '#E8EEFB',
  success: '#1E8E5A',
  successSoft: '#E5F5EC',
  warning: '#B26A00',
  warningSoft: '#FFF3DD',
  danger: '#C0392B',
  dangerSoft: '#FDECEA',
  examiner: '#EEF1F7',
  learner: '#E8EEFB',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
export const font = { small: 13, body: 15, large: 17, title: 22, hero: 28 } as const;

/** Width at which we switch to side-by-side panels (tablet / desktop web). */
export const WIDE_BREAKPOINT = 900;
