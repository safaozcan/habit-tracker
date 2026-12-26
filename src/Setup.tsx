import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardPartToggles } from './CardPartToggles';
import { HabitCard } from './HabitCard';
import { resolveHabitColor } from './habitColors';
import { useHabits } from './HabitsContext';
import { LANGUAGES, useT } from './i18n';
import { OneLine } from './OneLine';
import { PalettePicker } from './PalettePicker';
import { getSampleHabit } from './sampleHabit';
import { Segments } from './Segments';
import type { ThemeMode } from './storage';
import { Tap } from './Tap';

const nothing = () => {};

/** Yeni kişiye bir kez gösterilen iki adım: dil ve renk, sonra kart görünümü. Seçimler hemen uygulanır ve saklanır. */
export function Setup() {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const { theme, finishSetup } = useHabits();
  const [step, setStep] = useState<1 | 2>(1);
  // İlk adım açılışta kaymadan görünür; yalnızca adımlar arasında geçilirken kayar.
  const [moved, setMoved] = useState(false);
  const goTo = (next: 1 | 2) => {
    setMoved(true);
    setStep(next);
  };

  useEffect(() => {
    if (step === 1) return;
    // Android'in geri tuşu uygulamadan çıkarmasın, ilk adıma döndürsün.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep(1);
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  const entering = step === 2 ? FadeInRight : FadeInLeft;
  return (
    <View style={[styles.page, { backgroundColor: theme.background, paddingTop: insets.top + 8 }]}>
      <View style={styles.top}>
        <View style={styles.side}>
          {step === 2 && (
            <Tap
              onPress={() => goTo(1)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              style={[styles.round, { backgroundColor: theme.card }]}
            >
              <Ionicons name="arrow-back" size={20} color={theme.text} />
            </Tap>
          )}
        </View>
        <Text
          style={[styles.counter, { color: theme.muted }]}
          accessibilityLabel={t('setup.step', { step })}
        >
          {step} / 2
        </Text>
        <View style={[styles.side, styles.right]}>
          <Tap onPress={finishSetup} hitSlop={12} accessibilityRole="button">
            <OneLine style={[styles.skip, { color: theme.text }]}>{t('setup.skip')}</OneLine>
          </Tap>
        </View>
      </View>
      <Animated.View
        key={step}
        entering={moved ? entering.duration(200) : undefined}
        style={styles.body}
      >
        <ScrollView contentContainerStyle={styles.content}>
          {step === 1 ? <ColorStep /> : <CardStep />}
        </ScrollView>
      </Animated.View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
        <Tap
          onPress={step === 1 ? () => goTo(2) : finishSetup}
          accessibilityRole="button"
          style={[styles.button, { backgroundColor: theme.accent }]}
        >
          <OneLine style={[styles.buttonText, { color: theme.onAccent }]}>
            {step === 1 ? t('setup.next') : t('setup.start')}
          </OneLine>
        </Tap>
      </View>
    </View>
  );
}

function ColorStep() {
  const { t } = useT();
  const {
    theme,
    isDark,
    language,
    selectLanguage,
    themeMode,
    selectThemeMode,
    palette,
    selectPalette,
  } = useHabits();
  const modes: { id: ThemeMode; label: string }[] = [
    { id: 'system', label: t('theme.system') },
    { id: 'light', label: t('theme.light') },
    { id: 'dark', label: t('theme.dark') },
  ];
  return (
    <>
      <View>
        <OneLine style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {t('setup.welcome')}
        </OneLine>
        <OneLine style={[styles.subtitle, { color: theme.muted }]}>{t('setup.color')}</OneLine>
      </View>
      <View style={styles.choices}>
        <Segments
          options={LANGUAGES.map(({ id, label }) => ({ id, label }))}
          selected={language}
          theme={theme}
          onSelect={selectLanguage}
        />
        <Segments options={modes} selected={themeMode} theme={theme} onSelect={selectThemeMode} />
      </View>
      <PalettePicker selected={palette.id} theme={theme} isDark={isDark} onSelect={selectPalette} />
    </>
  );
}

function CardStep() {
  const { t } = useT();
  const { theme, palette, hiddenParts, today } = useHabits();
  const habit = useMemo(() => {
    const sample = getSampleHabit(today);
    return { ...sample, color: resolveHabitColor(sample.color, palette) };
  }, [today, palette]);
  return (
    <>
      <OneLine style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {t('setup.card')}
      </OneLine>
      {/* Yalnızca örnektir: dokunulmaz, ekran okuyucu da atlar. */}
      <View
        style={styles.sample}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <HabitCard
          habit={habit}
          today={today}
          day={today}
          theme={theme}
          palette={palette}
          hiddenParts={hiddenParts}
          onMark={nothing}
          onAdd={nothing}
          onHistory={nothing}
        />
      </View>
      <CardPartToggles />
      <OneLine style={[styles.note, { color: theme.muted }]}>{t('setup.later')}</OneLine>
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 20 },
  side: { flex: 1, alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: { fontSize: 15, fontWeight: '600' },
  skip: { fontSize: 16, fontWeight: '600' },
  body: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 20 },
  title: { fontSize: 28, fontWeight: '800' },
  subtitle: { fontSize: 18, marginTop: 4 },
  choices: { gap: 10 },
  sample: { pointerEvents: 'none' },
  note: { fontSize: 14, marginLeft: 4, marginTop: -12 },
  bottom: { paddingHorizontal: 20, paddingTop: 12 },
  button: { borderRadius: 28, paddingVertical: 16, alignItems: 'center' },
  buttonText: { fontSize: 17, fontWeight: '700' },
});
