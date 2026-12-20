import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { addDays, dayNumber, dayShort, formatLong, formatMonth, isDone, lastSevenDays } from './dates';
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

/** Ana ekranın üstündeki günler; kaydırarak geriye gidilir, dokununca gün seçilir. */
export function DayStrip({ habits, today, day, theme, onSelect }: Props) {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<number>>(null);
  const [page, setPage] = useState(0);

  return (
    <View style={styles.strip}>
      <View style={styles.bar}>
        <Text style={[styles.month, { color: theme.muted }]} numberOfLines={1}>
          {/* İki aya yayılan haftada ortadaki gün, çoğunluktaki ayı verir. */}
          {formatMonth(pageDays(today, page)[3])}
        </Text>
        {(page !== 0 || day !== today) && (
          <Pressable
            onPress={() => {
              onSelect(today);
              list.current?.scrollToOffset({ offset: 0, animated: true });
            }}
            hitSlop={10}
            accessibilityRole="button"
          >
            <Text style={[styles.back, { color: theme.text }]}>Bugüne dön</Text>
          </Pressable>
        )}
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
  month: { flex: 1, fontSize: 14, fontWeight: '600' },
  back: { fontSize: 14, fontWeight: '700' },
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
