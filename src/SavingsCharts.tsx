import { StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import { BarChart } from './BarChart';
import {
  CompareNote,
  describeChange,
  describeReached,
  RowsCard,
  type OwnChartsProps,
} from './chartParts';
import { getAmountSeries, getBuckets, getGroups, getMonthWeeks, round, toBars } from './charts';
import { formatDate, formatMonth, formatShort } from './dates';
import { dailyTargetOn } from './goals';
import { GroupBars } from './GroupBars';
import { useT } from './i18n';
import { LineChart, Sparkline } from './LineChart';
import { OneLine } from './OneLine';
import { getGrowth, getProgress, getSum } from './savings';
import { getBestMonth, getBestWeek } from './sessions';
import { StatTile } from './StatTile';
import type { Theme } from './theme';
import { unitLabel } from './units';
import { getPeriods } from './workouts';

/** Bundan uzaktaki bitiş tahmini yazılmaz. */
const MAX_FORECAST_YEARS = 2;

type GoalCardProps = {
  goal: number;
  today: string;
  progress: ReturnType<typeof getProgress>;
  format: (value: number) => string;
  color: string;
  theme: Theme;
};

/** Toplam hedefin ne kadarının dolduğu ve bu hızla ne zaman biteceği */
function GoalCard({ goal, today, progress, format, color, theme }: GoalCardProps) {
  const { t } = useT();
  const { total, ratio, reached, finish } = progress;
  const isNear =
    !!finish && Number(finish.slice(0, 4)) - Number(today.slice(0, 4)) <= MAX_FORECAST_YEARS;
  const forecast = reached
    ? t('savings.reached', { date: formatDate(reached) })
    : isNear
      ? t('savings.finish', { month: formatMonth(finish) })
      : t('savings.keepGoing');
  return (
    <View accessible style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.row}>
        <Text style={[styles.title, { color: theme.text }]}>{t('savings.goal')}</Text>
        <Text style={[styles.title, { color: theme.text }]}>
          {t('savings.percent', { percent: Math.floor(ratio * 100) })}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: theme.subtle }]}>
        <View style={[styles.fill, { backgroundColor: color, width: `${ratio * 100}%` }]} />
      </View>
      <View style={styles.row}>
        <OneLine style={[styles.amount, { color: theme.text }]}>
          {t('savings.goalAmount', { total: formatAmount(total), goal: format(goal) })}
        </OneLine>
        {!reached && (
          <OneLine style={[styles.note, { color: theme.muted }]}>
            {t('savings.left', { amount: format(round(goal - total)) })}
          </OneLine>
        )}
      </View>
      <OneLine style={[styles.note, { color: theme.muted }]}>{forecast}</OneLine>
    </View>
  );
}

/** Birikimin hedefi, büyümesi, kaynakları ve rekorları */
export function SavingsCharts({
  habit,
  year,
  month,
  today,
  empty,
  dailyTargets,
  color,
  theme,
  pageTheme,
}: OwnChartsProps) {
  const { t } = useT();
  const format = (value: number) =>
    `${formatAmount(round(value))} ${unitLabel(habit.unit, value)}`;

  // --- Tüm zamanlar: hedef ve rekorlar ---
  const all = getAmountSeries(habit, '', '9999');
  const days = Object.keys(all);
  const bestDay = days.reduce<string | null>(
    (best, day) => (best === null || all[day] > all[best] ? day : best),
    null,
  );
  const [bestWeek, bestMonth] = [getBestWeek(all), getBestMonth(all)];
  const goal = habit.savingsGoal ? (
    <GoalCard
      goal={habit.savingsGoal}
      today={today}
      progress={getProgress(all, habit.savingsGoal, today)}
      format={format}
      color={color}
      theme={theme}
    />
  ) : null;
  const records = (
    <RowsCard
      title={t('workout.recordsTitle')}
      note={t('workout.recordsNote')}
      rows={[
        ...(bestDay
          ? [{ name: t('savings.bestDay'), value: format(all[bestDay]), note: formatDate(bestDay) }]
          : []),
        ...(bestWeek
          ? [
              {
                name: t('savings.bestWeek'),
                value: format(bestWeek.value),
                note: t('move.weekRange', {
                  start: formatShort(bestWeek.start),
                  end: formatDate(bestWeek.end),
                }),
              },
            ]
          : []),
        ...(bestMonth
          ? [
              {
                name: t('savings.bestMonth'),
                value: format(bestMonth.value),
                note: formatMonth(bestMonth.start),
              },
            ]
          : []),
      ]}
      theme={theme}
    />
  );
  if (empty) {
    return (
      <>
        {goal}
        {records}
      </>
    );
  }

  const { current, previous } = getPeriods(year, month, today);
  const yearly = month === null;
  const buckets = getBuckets(year, month);
  const amounts = getAmountSeries(habit, ...current);
  const before = getAmountSeries(habit, ...previous);
  const [total, totalBefore] = [getSum(amounts), getSum(before)];
  const [count, countBefore] = [Object.keys(amounts).length, Object.keys(before).length];
  const average = count > 0 ? total / count : 0;
  const averageBefore = countBefore > 0 ? totalBefore / countBefore : 0;

  const compares = [
    describeChange(total, totalBefore),
    describeChange(count, countBefore),
    describeChange(average, averageBefore),
  ].some(({ note }) => note);

  const growth = getGrowth(all, buckets, today);
  const reached = Object.keys(amounts).filter((day) => {
    const target = dailyTargetOn(habit, day);
    return target !== undefined && amounts[day] >= target;
  }).length;

  return (
    <>
      {goal}
      {compares && <CompareNote previous={previous} yearly={yearly} theme={pageTheme} />}
      <View style={styles.tiles}>
        <StatTile
          label={t('savings.period')}
          value={format(total)}
          {...describeChange(total, totalBefore)}
          theme={theme}
        >
          <Sparkline values={Object.values(amounts)} color={color} />
        </StatTile>
        <StatTile label={t('savings.all')} value={format(getSum(all))} theme={theme} />
        <StatTile
          label={t('savings.count')}
          value={formatAmount(count)}
          {...describeChange(count, countBefore)}
          theme={theme}
        />
        <StatTile
          label={t('savings.average')}
          value={format(average)}
          {...describeChange(average, averageBefore)}
          theme={theme}
        />
      </View>

      {growth.length > 0 && (
        <LineChart
          title={t('savings.growth')}
          summary={
            growth.length > 1
              ? t('workout.range', {
                  first: format(growth[0].value),
                  last: format(growth[growth.length - 1].value),
                })
              : format(growth[0].value)
          }
          points={growth.map(({ index, name, value }) => ({
            at: index / (buckets.length - 1),
            name,
            value,
          }))}
          axis={buckets.flatMap(({ axis }, i) =>
            axis ? [{ at: i / (buckets.length - 1), label: axis }] : [],
          )}
          format={format}
          color={color}
          theme={theme}
        />
      )}

      {total > 0 && (
        <BarChart
          title={t(yearly ? 'savings.months' : 'savings.weeks')}
          summary={t('chart.total', { amount: format(total) })}
          bars={toBars(yearly ? buckets : getMonthWeeks(year, month), amounts, 'sum')}
          format={format}
          color={color}
          theme={theme}
        />
      )}
      {total > 0 && dailyTargets && (
        <BarChart
          title={t('savings.days')}
          summary={describeReached(reached, count)}
          bars={toBars(buckets, amounts, 'sum')}
          target={dailyTargets}
          format={format}
          color={color}
          theme={theme}
        />
      )}
      <GroupBars
        title={t('template.savings.source.groupLabel')}
        groups={getGroups(habit, 'source', amounts)}
        format={format}
        color={color}
        theme={theme}
      />
      {records}
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 16, fontWeight: '700' },
  amount: { fontSize: 15, fontWeight: '600' },
  note: { fontSize: 13 },
  track: { height: 14, borderRadius: 7, overflow: 'hidden' },
  fill: { height: 14, borderRadius: 7 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
