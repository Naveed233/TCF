import { SKILLS } from '@core/index';

import { ICON_DATA } from '@/components/icon-data';
import { colors, courseColors, ink, skillColors } from '@/lib/theme';

/** WCAG 2.x contrast ratio between two #RRGGBB colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('theme contrast (WCAG AA)', () => {
  const text: [string, string, string][] = [
    ['text on bg', colors.text, colors.bg],
    ['text on card', colors.text, colors.card],
    ['heading on bg', colors.heading, colors.bg],
    ['muted on bg', colors.muted, colors.bg],
    ['muted on card', colors.muted, colors.card],
    ['subtle on card', colors.subtle, colors.card],
    ['subtle on bg', colors.subtle, colors.bg],
    ['primary button', colors.primaryText, colors.primary],
    ['primary text on soft', colors.primary, colors.primarySoft],
    ['primary text on bg', colors.primary, colors.bg],
    ['success on soft', colors.success, colors.successSoft],
    ['warning on soft', colors.warning, colors.warningSoft],
    ['danger on soft', colors.danger, colors.dangerSoft],
    ['danger on card', colors.danger, colors.card],
    ['learner bubble', colors.learnerText, colors.learner],
    ['learner meta', colors.learnerMuted, colors.learner],
    ['route card text', ink.text, ink.bg],
    ['route card muted', ink.muted, ink.bg],
  ];
  it.each(text)('%s ≥ 4.5', (_label, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(SKILLS)('%s skill colours: text, button and line pairs', (skill) => {
    const c = skillColors[skill];
    expect(contrast(c.text, colors.card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.text, colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.text, c.soft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.onFill, c.fill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.line, ink.bg)).toBeGreaterThanOrEqual(3);
  });

  it.each(Object.keys(courseColors))('%s course colours: text, button and line pairs', (course) => {
    const c = courseColors[course as keyof typeof courseColors];
    expect(contrast(c.text, colors.card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.text, colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.text, c.soft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.onFill, c.fill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.line, ink.bg)).toBeGreaterThanOrEqual(3);
  });

  it('input borders reach 3:1 on cards', () => {
    expect(contrast(colors.borderStrong, colors.card)).toBeGreaterThanOrEqual(3);
  });
});

describe('icon data', () => {
  it('every icon has at least one path', () => {
    for (const [name, icon] of Object.entries(ICON_DATA)) {
      expect(icon.regular.length).toBeGreaterThan(0);
      if ('duotone' in icon) expect(icon.duotone.solid.length).toBeGreaterThan(0);
      expect(name).toMatch(/^[a-z-]+$/);
    }
  });
});
