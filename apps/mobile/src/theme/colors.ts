export const colors = {
  bgDeep: '#0B1030',
  bgDeep2: '#1A0F3D',
  bgCard: '#151A3A',
  bgElevated: '#1F2552',
  textPrimary: '#F5F7FF',
  textSecondary: '#A9B0D6',
  textMuted: '#6B72A0',
  accent: '#F2C14E',
  accentDark: '#C99E2E',
  success: '#219B59',
  danger: '#E53935',
  cardRed: '#E53935',
  cardBlue: '#2475D5',
  cardGreen: '#219B59',
  cardYellow: '#E8AC16',
  border: 'rgba(255,255,255,0.08)',
} as const;

export type AppColor = keyof typeof colors;
