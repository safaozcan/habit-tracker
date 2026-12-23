import { t, type MessageKey } from './i18n';
import { fold } from './units';

/** Kas grupları, gösterim sırasıyla. Kimlikler kayıtlarda saklandığı için değişmez. */
export const MUSCLES = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'other'] as const;

export type MuscleId = (typeof MUSCLES)[number];

/** Kullanıcının kendi hareketleri için seçtikleri; anahtar `fold(ad)` */
export type CustomMuscles = Record<string, MuscleId>;

/** Hazır hareketlerin grupları. Hareket adları bütün dillerde aynıdır, yalnızca harf büyüklüğü değişir. */
const PRESET_MUSCLES: Record<string, MuscleId> = {
  'bench press': 'chest',
  'incline bench press': 'chest',
  'dumbbell press': 'chest',
  dips: 'chest',
  deadlift: 'back',
  'barbell row': 'back',
  'pull-up': 'back',
  'chin-up': 'back',
  'lat pulldown': 'back',
  'dumbbell row': 'back',
  'seated cable row': 'back',
  'overhead press': 'shoulders',
  'lateral raise': 'shoulders',
  'face pull': 'shoulders',
  'biceps curl': 'arms',
  'hammer curl': 'arms',
  'triceps pushdown': 'arms',
  squat: 'legs',
  'front squat': 'legs',
  'romanian deadlift': 'legs',
  'leg press': 'legs',
  lunge: 'legs',
  'leg curl': 'legs',
  'leg extension': 'legs',
  'hip thrust': 'legs',
  'calf raise': 'legs',
};

export function presetMuscle(name: string): MuscleId | undefined {
  return PRESET_MUSCLES[fold(name)];
}

/** Hareketin kas grubu; kullanıcının eklediği harekette henüz seçilmediyse undefined */
export function muscleOf(name: string, custom?: CustomMuscles): MuscleId | undefined {
  return presetMuscle(name) ?? custom?.[fold(name)];
}

export function muscleLabel(id: MuscleId): string {
  return t(`muscle.${id}` as MessageKey);
}
