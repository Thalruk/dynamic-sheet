export type ThemeMode = 'system' | 'dark' | 'light';

export interface ThemeOption {
  value: ThemeMode;
  label: string;
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
];

export function toColorScheme(mode: ThemeMode): 'dark light' | 'dark' | 'light' {
  return mode === 'system' ? 'dark light' : mode;
}
