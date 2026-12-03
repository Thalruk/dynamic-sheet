export type ThemeMode = 'system' | 'dark' | 'light';
export type CssColorScheme = 'dark light' | 'dark' | 'light';

export interface ThemeOption {
  readonly value: ThemeMode;
  readonly label: string;
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
];

export function toColorScheme(mode: ThemeMode): CssColorScheme {
  return mode === 'system' ? 'dark light' : mode;
}
