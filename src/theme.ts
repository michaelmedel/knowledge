export const colors = {
  background: '#070908',
  surface: '#0D120F',
  text: '#E6ECE7',
  muted: '#89958D',
  subtle: '#58655D',
  border: '#27312A',
  accent: '#A7E28F',
  accentSoft: '#142018',
  white: '#111713',
  amber: '#E8B86E',
  danger: '#F08D75',
};

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 36,
};

export const typography = {
  display: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700' as const,
    letterSpacing: -1.1,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
  },
  section: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
};
