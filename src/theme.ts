export const colors = {
  background: '#070908',
  surface: '#0D120F',
  text: '#F0F4F1',
  muted: '#A0ABA4',
  subtle: '#748078',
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
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '600' as const,
    letterSpacing: -0.8,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
  },
  section: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
  },
  body: {
    fontSize: 17,
    lineHeight: 27,
    fontWeight: '400' as const,
  },
  small: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500' as const,
  },
};
