import { StyleSheet, Text, View } from 'react-native';

import { getHeatColors } from './habitColors';
import { useT } from './i18n';
import type { Theme } from './theme';

/** Takvim ve yıl ızgarasındaki yoğunluk renklerinin açıklaması */
export function HeatLegend({ theme }: { theme: Theme }) {
  const { t } = useT();
  return (
    <View
      style={styles.legend}
      accessible
      accessibilityLabel={t('heat.legendLabel')}
    >
      <Text style={[styles.text, { color: theme.muted }]}>{t('heat.low')}</Text>
      {getHeatColors(theme).map(({ color }) => (
        <View key={color} style={[styles.box, { backgroundColor: color }]} />
      ))}
      <Text style={[styles.text, { color: theme.muted }]}>{t('heat.full')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  text: { fontSize: 13, marginHorizontal: 2 },
  box: { width: 14, height: 14, borderRadius: 4 },
});
