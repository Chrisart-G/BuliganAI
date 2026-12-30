export type ThemeMode = 'light' | 'dark';

export interface AppTheme {
  mode: ThemeMode;
  bg: string;
  surface: string;
  surfaceMuted: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  onPrimary: string;
  accentPurple: string;
  accentCyan: string;
  danger: string;
  dangerBg: string;
  warning: string;
  warningBg: string;
  success: string;
  successBg: string;
  info: string;
  infoBg: string;
  bentoVoiceBg: string;
  bentoVoiceText: string;
  bentoChatBg: string;
  bentoChatText: string;
  bentoSosBg: string;
  bentoSosText: string;
  bentoTyphoonBg: string;
  bentoTyphoonText: string;
  bentoQuakeBg: string;
  bentoQuakeText: string;
  bentoFireBg: string;
  bentoFireText: string;
  bentoEvacBg: string;
  bentoEvacText: string;
  userBubbleBg: string;
  userBubbleText: string;
  assistantBubbleBg: string;
  assistantBubbleText: string;
  inputBg: string;
  overlayBg: string;
}

export const LIGHT_THEME: AppTheme = {
  mode: 'light',
  bg: '#F8F8F6',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F1EC',
  surfaceElevated: '#FFFFFF',
  border: '#E6E6DE',
  text: '#111827',
  textMuted: '#4B5563',
  textSubtle: '#6B7280',
  primary: '#111827',
  onPrimary: '#FFFFFF',
  accentPurple: '#7C3AED',
  accentCyan: '#0891B2',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  success: '#15803D',
  successBg: '#DCFCE7',
  info: '#1D4ED8',
  infoBg: '#DBEAFE',
  // Pastel Bento surfaces inspired by Arobix & PulseAI references
  bentoVoiceBg: '#E0D7FF',
  bentoVoiceText: '#1E1B4B',
  bentoChatBg: '#FEF08A',
  bentoChatText: '#422006',
  bentoSosBg: '#18181B',
  bentoSosText: '#FFFFFF',
  bentoTyphoonBg: '#DBEAFE',
  bentoTyphoonText: '#1E3A8A',
  bentoQuakeBg: '#FFEDD5',
  bentoQuakeText: '#7C2D12',
  bentoFireBg: '#FEE2E2',
  bentoFireText: '#7F1D1D',
  bentoEvacBg: '#DCFCE7',
  bentoEvacText: '#14532D',
  userBubbleBg: '#FEF08A',
  userBubbleText: '#1F2937',
  assistantBubbleBg: '#FFFFFF',
  assistantBubbleText: '#111827',
  inputBg: '#FFFFFF',
  overlayBg: 'rgba(17, 24, 39, 0.55)',
};

export const DARK_THEME: AppTheme = {
  mode: 'dark',
  bg: '#0B0F19',
  surface: '#151B2B',
  surfaceMuted: '#1E273B',
  surfaceElevated: '#1C2438',
  border: '#2A344D',
  text: '#F8FAFC',
  textMuted: '#CBD5E1',
  textSubtle: '#94A3B8',
  primary: '#F8FAFC',
  onPrimary: '#0B0F19',
  accentPurple: '#A78BFA',
  accentCyan: '#22D3EE',
  danger: '#F87171',
  dangerBg: '#450A0A',
  warning: '#FBBF24',
  warningBg: '#451A03',
  success: '#4ADE80',
  successBg: '#052E16',
  info: '#60A5FA',
  infoBg: '#172554',
  bentoVoiceBg: '#2E1E5C',
  bentoVoiceText: '#EDE9FE',
  bentoChatBg: '#42380B',
  bentoChatText: '#FEF9C3',
  bentoSosBg: '#7F1D1D',
  bentoSosText: '#FEF2F2',
  bentoTyphoonBg: '#172554',
  bentoTyphoonText: '#DBEAFE',
  bentoQuakeBg: '#431407',
  bentoQuakeText: '#FFEDD5',
  bentoFireBg: '#450A0A',
  bentoFireText: '#FEE2E2',
  bentoEvacBg: '#052E16',
  bentoEvacText: '#DCFCE7',
  userBubbleBg: '#3730A3',
  userBubbleText: '#F8FAFC',
  assistantBubbleBg: '#151B2B',
  assistantBubbleText: '#F1F5F9',
  inputBg: '#151B2B',
  overlayBg: 'rgba(0, 0, 0, 0.78)',
};

export function getTheme(mode: ThemeMode): AppTheme {
  return mode === 'dark' ? DARK_THEME : LIGHT_THEME;
}
