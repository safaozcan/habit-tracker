import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import {
  addDays,
  dayNumber,
  dayShort,
  formatDate,
  formatLong,
  formatShort,
  isDone,
  lastSevenDays,
} from './dates';
import type { Habit } from './storage';
import type { Theme } from './theme';

/** Yedişer günlük sayfalar: 0 son 7 gün, 1 ondan önceki 7 gün... Yaklaşık iki yıl geriye gider. */
const PAGES = Array.from({ length: 104 }, (_, page) => page);

type Props = {
  habits: Habit[];
  today: string;
  /** Seçili gün */
  day: string;
  theme: Theme;
  onSelect: (day: string) => void;
};

const pageDays = (today: string, page: number) => lastSevenDays(addDays(today, page * -7));

function formatRange(first: string, last: string, today: string): string {
  if (last.slice(0, 4) !== today.slice(0, 4)) return `${formatShort(first)} – ${formatDate(last)}`;
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${sameMonth ? dayNumber(first) : formatShort(first)} – ${formatShort(last)}`;
}

/** Ana ekranın üstündeki günler; kaydırarak ya da oklarla geriye gidilir, dokununca gün seçilir. */
export function DayStrip({ habits, today, day, theme, onSelect }: Props) {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<number>>(null);
  const [page, setPage] = useState(0);
  const visible = pageDays(today, page);

  const goTo = (next: number) =>
    list.current?.scrollToOffset({ offset: next * width, animated: true });

  const arrow = (direction: -1 | 1) => {
    const next = page - direction;
    const enabled = next >= 0 && next < PAGES.length;
    return (
      <Pressable
        onPress={() => goTo(next)}
        disabled={!enabled}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityState={{ disabled: !enabled }}
        accessibilityLabel={direction < 0 ? 'Önceki 7 gün' : 'Sonraki 7 gün'}
        style={[styles.arrow, { backgroundColor: theme.card }, !enabled && styles.disabled]}
      >
        <Ionicons
          name={direction < 0 ? 'chevron-back' : 'chevron-forward'}
          size={18}
          color={theme.text}
        />
      </Pressable>
    );
  };

  return (
    <View style={styles.strip}>
      <View style={styles.bar}>
        <Text style={[styles.range, { color: theme.muted }]} numberOfLines={1}>
          {formatRange(visible[0], visible[6], today)}
        </Text>
        {(page !== 0 || day !== today) && (
          <Pressable
            onPress={() => {
              onSelect(today);
              goTo(0);
            }}
            hitSlop={10}
            accessibilityRole="button"
          >
            <Text style={[styles.back, { color: theme.text }]}>Bugüne dön</Text>
          </Pressable>
        )}
        {arrow(-1)}
        {arrow(1)}
      </View>
      <FlatList
        ref={list}
        data={PAGES}
        keyExtractor={String}
        extraData={[habits, today, day, theme]}
        horizontal
        // Ters liste: en yeni günler başta açılır, eskiler solda kalır.
        inverted
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialNumToRender={2}
        windowSize={5}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        scrollEventThrottle={32}
        onScroll={({ nativeEvent }) => {
          const next = Math.round(nativeEvent.contentOffset.x / width);
          setPage(Math.min(Math.max(next, 0), PAGES.length - 1));
        }}
        renderItem={({ item }) => (
          <View style={[styles.page, { width }]}>
            {pageDays(today, item).map((key) => {
              const selected = key === day;
              const hasRecord = habits.some((habit) => isDone(habit.done, key));
              return (
                <Pressable
                  key={key}
                  onPress={() => onSelect(key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${formatLong(key)}${hasRecord ? ', kayıt var' : ''}`}
                  style={({ pressed }) => [styles.day, pressed && styles.pressed]}
                >
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[styles.dayName, { color: selected ? theme.text : theme.muted }]}
                  >
                    {dayShort(key)}
                  </Text>
                  <View
                    style={[
                      styles.circle,
                      { backgroundColor: selected ? theme.accent : theme.card },
                      key === today && { borderWidth: 2, borderColor: theme.accent },
                    ]}
                  >
                    <Text
                      maxFontSizeMultiplier={1.2}
                      style={[styles.number, { color: selected ? theme.onAccent : theme.text }]}
                    >
                      {dayNumber(key)}
                    </Text>
                  </View>
                  <View style={[styles.dot, hasRecord && { backgroundColor: theme.muted }]} />
                </Pressable>
              );
            })}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Sayfanın 20'lik kenar boşluğunu aşar; günler ekranın kenarına kadar kayar.
  strip: { marginHorizontal: -20, gap: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20 },
  range: { flex: 1, fontSize: 14, fontWeight: '600' },
  back: { fontSize: 14, fontWeight: '700' },
  arrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
  page: { flexDirection: 'row', paddingHorizontal: 14 },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  pressed: { opacity: 0.6 },
  dayName: { fontSize: 12, fontWeight: '600' },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: { fontSize: 15, fontWeight: '700' },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
});
