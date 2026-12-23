# Ağırlık detayları ve grafikleri: uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Ağırlık antrenmanına tür, süre, kas grubu ve gün seçerek kopyalama eklemek; grafikleri zenginleştirmek.

**Architecture:** Yeni alanlar `templates.ts` tanımına girer. Hesaplar saf işlevler olarak `workouts.ts` ve
`muscles.ts` içinde, çizim `LineChart` ve `RadarChart` bileşenlerinde durur; `WorkoutCharts` bunları birleştirir.

**Tech Stack:** Expo SDK 58, TypeScript, Jest, `react-native-svg` 15.16.0.

**Spec:** [2026-12-23-agirlik-detaylari-design.md](../specs/2026-12-23-agirlik-detaylari-design.md)

## Global Constraints

- Eski kayıt, günlük toplam, seri ve hedef hesabı değişmez; kayıt dönüştürülmez.
- Her metin `tr.json` ve `en.json` içindedir; `Intl` kullanılmaz.
- Tek yeni paket `react-native-svg` 15.16.0 (Expo SDK 58'in önerdiği sürüm).
- Her görev sonunda `npx tsc --noEmit`, `npx expo lint` ve ilgili testler geçer.

## Review Focus

- Detaysız eski kilo kaydına yalnızca tür ya da süre eklemek: eski toplam kalmalı. (Görev 1)
- 31 Mart'ta önceki ayla kıyas: Şubat'ın son gününde durmalı, Mart'a taşmamalı. (Görev 3)
- Dönemde tek antrenman: çizgi yerine tek nokta, hata yok. (Görev 3)
- Yalnızca kilosuz hareketler: 1RM ve hacim yerine tekrar ölçüsü. (Görev 3)
- Aynı hareketin bir günde iki kez girilmesi: tek noktada birleşmeli. (Görev 3)

### Görev 1: Tür, süre ve kas grubu

**Files:** Create `src/muscles.ts`, `src/__tests__/muscles.test.ts`; Modify `src/templates.ts`, `src/storage.ts`,
`src/HabitsContext.tsx`, `src/records.ts`, `src/DetailSheet.tsx`, `src/ItemCard.tsx`, dil dosyaları, `src/__tests__/templates.test.ts`

**Produces:**
- `MuscleId = 'chest'|'back'|'shoulders'|'arms'|'legs'|'core'|'other'`, `MUSCLES: MuscleId[]`,
  `presetMuscle(name): MuscleId | undefined`, `muscleOf(name, custom?): MuscleId | undefined`, `muscleLabel(id): string`
- `Habit.muscles?: Record<string, MuscleId>` (anahtar `fold(ad)`)
- `TextField.options?: string[]`; `strength` alanları sırayla `type`, `duration`, `exercises`
- `getDetailAmount(habit, day, details): number` (`records.ts`), `saveDetails(id, day, details, muscles?)`

- [x] Testler: 26 hazır hareketin hepsinin iki dilde de grubu var ve aynı; kullanıcının seçimi `muscleOf` ile bulunur;
  bilinmeyen harekette `undefined`; eski 4000 kg kaydına yalnız tür eklenince `getDetailAmount` 4000, sonra süre
  eklenince yine 4000, hareketler silinince 0. Çalıştır, başarısız olduğunu gör.
- [x] Uygula, testler geçsin, commit.

### Görev 2: Gün seçerek kopyalama

**Files:** Create `src/CopyDayPicker.tsx`; Modify `src/templates.ts`, `src/DetailSheet.tsx`, dil dosyaları, `src/__tests__/templates.test.ts`

**Produces:** `getCopyDays(all, template, field, day): { day: string; type?: string; items: Item[] }[]`, yeniden eskiye

- [x] Test: düzenlenen gün ve hareketsiz günler listede yok, sıra yeniden eskiye, tür dolu gelir.
- [x] Uygula: zaten ekli hareket eklenmez, tür yalnızca boşsa dolar. Testler geçsin, commit.

### Görev 3: Hesaplar

**Files:** Create `src/workouts.ts`, `src/curve.ts`, `src/__tests__/workouts.test.ts`, `src/__tests__/curve.test.ts`; Modify `src/charts.ts`

**Produces:**
- `getPeriods(year, month: number|null, today): { current: [string, string]; previous: [string, string] }`
- `getWorkouts(habit, start, end): Workout[]`, `getTotals(habit, start, end): { volume; workouts; sets; reps }`
- `estimateMax({ reps, weight }): number | null`; 12 tekrardan sonrası `null`
- `getMeasures(workouts, name): Measure[]`, `getExerciseSeries(workouts, name, measure): Series`, `Measure = 'weight'|'max'|'volume'|'reps'`
- `getRecords(workouts): ExerciseRecord[]`, `getMuscleSets(workouts, custom?): Record<MuscleId, number>`,
  `getTypeCounts(workouts)`, `compareLastSameType(workouts)`
- `getMonthWeeks(year, month): Bucket[]`, `getRangeTicks(min, max): number[]`, `smoothPath(points): string`

- [x] Testler: 80×5 → 93,3; 1 tekrar → ağırlığın kendisi; 13 tekrar → `null`; 31 Mart 2026 kıyası 1–28 Şubat;
  29 Şubat 2028 yıl kıyası 28 Şubat 2027'de biter; eşit ağırlıkta çok tekrar rekordur; Review Focus maddeleri;
  Aralık 2026 haftaları 1–6 ... 28–31; eğri noktaların aralığını aşmaz.
- [x] Uygula, testler geçsin, commit.

### Görev 4: Grafikler

**Files:** Create `src/LineChart.tsx`, `src/RadarChart.tsx`, `src/WorkoutCharts.tsx`; Modify `src/HabitCharts.tsx`, dil dosyaları, `package.json`

**Consumes:** Görev 1 ve 3'ün bütün işlevleri.

- [x] Belgedeki 1–8 sırasıyla kur: özet kutuları, gelişim, haftalık kilo, rekorlar, kas grupları, türler, süre, bugünkü grafikler.
- [x] Web derlemesinde açık ve koyu temada, iki dilde, tek kayıtla ve boş dönemde ekranlara bak.
- [x] Bütün testler, lint, tip denetimi; commit, PR.
