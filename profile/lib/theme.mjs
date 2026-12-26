export const DEFAULT_THEME = {
  light: {
    bg: '#FBF3EC',
    border: '#EAD3CC',
    text: '#1E0B0C',
    muted: '#7A5E5A',
    squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
  },
  dark: {
    bg: '#140A0B',
    border: '#2E1A1C',
    text: '#FBF3EC',
    muted: '#A98F8B',
    squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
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
    ? ['#3A0B0E', '#5A0D12', '#7A1016', '#9A1218', '#C51319', '#E1141A', '#FF5A5E']
    : ['#F6D6CF', '#F7C6BF', '#F3A89F', '#F08A80', '#E1141A', '#B80E14', '#7D080D'];

  const languageShades = isDark
    ? ['#FF5A5E', '#E1141A', '#9A1218', '#C94A4A', '#5A0D12', '#7D5E5A']
    : ['#E1141A', '#9A0B10', '#F08A80', '#C94A4A', '#F7C6BF', '#A5837E'];

  return {
    mode,
    isDark,
    bg: override.bg || base.bg,
    border: override.border || base.border,
    text: override.text || base.text,
    muted: override.muted || base.muted,
    squares,
    empty: squares[0],
    accent: isDark ? '#FF5A5E' : '#E1141A',
    accentStrong: isDark ? '#FF5A5E' : '#9A0B10',
    accentMid: isDark ? '#E1141A' : '#E1141A',
    accentSoft: isDark ? '#5A0D12' : '#F7C6BF',
    tileBg: isDark ? '#1D0E0F' : '#F5E8E0',
    pillBg: isDark ? '#221112' : '#F3E4DC',
    subtleBorder: isDark ? '#3B2124' : '#E3C8C0',
    portraitShades,
    languageShades,
  };
}
