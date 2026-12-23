import { formatAmount } from './amount';
import { t } from './i18n';

/** 45 → "45 dk", 289 → "4 sa 49 dk", 120 → "2 sa" */
export function formatDuration(minutes: number): string {
  const whole = Math.round(minutes);
  if (whole < 60) return t('move.minutes', { minutes: formatAmount(whole) });
  const hours = formatAmount(Math.floor(whole / 60));
  if (whole % 60 === 0) return t('duration.wholeHours', { hours });
  return t('move.hours', { hours, minutes: whole % 60 });
}
