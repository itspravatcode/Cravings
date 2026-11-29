import { Appearance } from 'react-native';

/**
 * Design tokens taken from the Cravings mockups: warm cream surfaces, orange primary, with a matching dark palette.
 *
 * The scheme is read once at startup and styles are built from it (StyleSheet.create at module level), so a change
 * of the phone's theme shows the next time the app opens. That keeps every component simple and fast.
 */
export const scheme: 'light' | 'dark' = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';

const light = {
  primary: '#F7801E',
  primaryDark: '#D9650A',
  primarySoft: '#FFEBD6',
  onPrimary: '#FFFFFF',
  background: '#FFF9F2',
  surface: '#FFFFFF',
  surfaceMuted: '#F6F1EA',
  /** Card background for unread items. */
  surfaceHighlight: '#FFFDFA',
  text: '#1F1A17',
  textSecondary: '#6B635C',
  textMuted: '#A39A92',
  border: '#EFE6DC',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  success: '#16A34A',
  plan: '#16A34A',
  planSoft: '#DCFCE7',
  poll: '#7C3AED',
  pollSoft: '#EDE9FE',
  pickup: '#2563EB',
  pickupSoft: '#DBEAFE',
  backdrop: 'rgba(0,0,0,0.3)',
  skeleton: '#EFE7DE',
};

const dark: typeof light = {
  primary: '#F7801E',
  primaryDark: '#FF9B4A',
  primarySoft: '#3A2515',
  onPrimary: '#FFFFFF',
  background: '#15110E',
  surface: '#1F1A16',
  surfaceMuted: '#2A231E',
  surfaceHighlight: '#261D16',
  text: '#F5EEE8',
  textSecondary: '#BDB2A8',
  textMuted: '#8A7F76',
  border: '#352C25',
  danger: '#F87171',
  dangerSoft: '#3D1A1A',
  success: '#22C55E',
  plan: '#34D399',
  planSoft: '#14302A',
  poll: '#A78BFA',
  pollSoft: '#2A2145',
  pickup: '#60A5FA',
  pickupSoft: '#172A45',
  backdrop: 'rgba(0,0,0,0.55)',
  skeleton: '#2C251F',
};

export const colors = scheme === 'dark' ? dark : light;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const font = {
  title: { fontSize: 26, fontWeight: '800' as const, color: colors.text },
  heading: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  subheading: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.textSecondary },
  tiny: { fontSize: 11, color: colors.textMuted },
};

export const shadow = {
  shadowColor: scheme === 'dark' ? '#000000' : '#7A4A1A',
  shadowOpacity: scheme === 'dark' ? 0.3 : 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
} as const;
