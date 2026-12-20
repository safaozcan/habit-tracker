import { Switch } from 'react-native';

import type { Theme } from './theme';

type Props = {
  value: boolean;
  label: string;
  theme: Theme;
  onChange: (value: boolean) => void;
};

/** Tema renkleriyle aç/kapa düğmesi */
export function Toggle({ value, label, theme, onChange }: Props) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ true: theme.accent, false: theme.subtle }}
      ios_backgroundColor={theme.subtle}
      thumbColor={value ? theme.onAccent : theme.muted}
    />
  );
}
