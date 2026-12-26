export const DEFAULT_THEME = {
  light: {
    bg: '#F3F7FC',
    border: '#D4E0F2',
    text: '#0B132B',
    muted: '#526487',
    squares: ['#E2EAF6', '#BAE6FD', '#38BDF8', '#7C3AED', '#4C1D95'],
  },
  dark: {
    bg: '#0A0F1E',
    border: '#1E2B4D',
    text: '#EAF6FF',
    muted: '#8B9DC3',
    squares: ['#131C35', '#2D1B69', '#6D28D9', '#A855F7', '#00F0FF'],
  },
};

export function resolvePalette(mode, configTheme = {}) {
  const isDark = mode === 'dark';
  const base = DEFAULT_THEME[mode] || DEFAULT_THEME.light;
  const override = configTheme?.[mode] || {};
  const squares = Array.isArray(override.squares) && override.squares.length === 5
    ? override.squares
    : base.squares;

  const portraitShades = isDark
    ? ['#1A1446', '#351B75', '#5B21B6', '#7C3AED', '#A855F7', '#22D3EE', '#00F0FF']
    : ['#CFFAFE', '#67E8F9', '#38BDF8', '#818CF8', '#7C3AED', '#4C1D95', '#0B132B'];

  const languageShades = isDark
    ? ['#00F0FF', '#A855F7', '#38BDF8', '#7C3AED', '#22D3EE', '#64748B']
    : ['#00B4D8', '#7C3AED', '#38BDF8', '#A855F7', '#4338CA', '#64748B'];

  return {
    mode,
    isDark,
    bg: override.bg || base.bg,
    border: override.border || base.border,
    text: override.text || base.text,
    muted: override.muted || base.muted,
    squares,
    empty: squares[0],
    accent: isDark ? '#00F0FF' : '#00A8CC',
    accentStrong: isDark ? '#00F0FF' : '#6D28D9',
    accentPurple: isDark ? '#A855F7' : '#7C3AED',
    accentMid: isDark ? '#A855F7' : '#7C3AED',
    accentSoft: isDark ? '#2D1B69' : '#BAE6FD',
    tileBg: isDark ? '#10172C' : '#E9F0FA',
    pillBg: isDark ? '#161E38' : '#E6EBF8',
    subtleBorder: isDark ? '#27365E' : '#C6D6EE',
    portraitShades,
    languageShades,
  };
}
