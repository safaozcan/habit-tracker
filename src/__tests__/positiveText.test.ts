import { describeChange, describeProgress, describeRating, describeReached } from '../chartParts';
import { getLabelStep, thinLabels } from '../charts';
import { LANGUAGES, setLanguage } from '../i18n';
import { formatRise } from '../MoodChart';
import {
  describeDay,
  describeMonth,
  getBestMonth,
  getHeadline,
  getInsights,
  getMonthComparison,
  getYearComparison,
  type MonthSummary,
} from '../periodSummary';
import { getHabitStats } from '../stats';
import { doneOn, makeHabit } from '../testHabit';

const TODAY = '2026-12-21';

afterEach(() => setLanguage('tr'));

describe('özet cümlesi', () => {
  const december = { year: 2026, month: 11, isCurrent: true };
  const march = { year: 2026, month: 2, isCurrent: false };
  const year = { year: 2026, month: null, isCurrent: true };

  test('yarısı ve üstü yapıldıysa yüzdeyi yazar', () => {
    expect(getHeadline({ ...december, percent: 50, activeDays: 12 })).toBe("Bu ay hedeflerinin %50'sini tuttun");
    expect(getHeadline({ ...march, percent: 74, activeDays: 12 })).toBe("Mart'ta hedeflerinin %74'ünü tuttun");
    expect(getHeadline({ ...year, percent: 80, activeDays: 12 })).toBe("2026'da hedeflerinin %80'ini tuttun");
  });

  test('altında kaldıysa yapılan günleri yazar', () => {
    expect(getHeadline({ ...december, percent: 49, activeDays: 9 })).toBe(
      'Bu ay 9 gün alışkanlıklarına zaman ayırdın',
    );
    expect(getHeadline({ ...march, percent: 10, activeDays: 3 })).toBe(
      "Mart'ta 3 gün alışkanlıklarına zaman ayırdın",
    );
    expect(getHeadline({ ...year, percent: 10, activeDays: 40 })).toBe(
      'Yılın 40 gününde en az bir alışkanlık yaptın',
    );
    setLanguage('en');
    expect(getHeadline({ ...march, percent: 10, activeDays: 1 })).toBe(
      'You made time for your habits on 1 day in March',
    );
  });

  test('kayıt yoksa süren dönemde ilk adıma çağırır, geçmiş dönemde susar', () => {
    expect(getHeadline({ ...december, percent: 0, activeDays: 0 })).toBe('Küçük bir adımla başla');
    expect(getHeadline({ ...year, percent: 0, activeDays: 0 })).toBe('Küçük bir adımla başla');
    expect(getHeadline({ ...march, percent: 0, activeDays: 0 })).toBeNull();
  });
});

describe('geride kalan dönem', () => {
  const habit = makeHabit({ createdOn: '2025-01-01', done: doneOn('2026-11-01', '2026-11-02', '2025-01-01') });

  test('önceki aydan ve yıldan geride olunca yazılmaz', () => {
    expect(getMonthComparison([habit], 2026, 11, TODAY, 1)).toBeNull();
    expect(getYearComparison([habit], 2026, TODAY, 0)).toBeNull();
  });

  test('aynı olunca yazılır, ikisi de boşsa yazılmaz', () => {
    // Kasım'ın ilk 21 gününün 21'i
    const days = Array.from({ length: 21 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
    const november = makeHabit({ createdOn: '2026-11-01', done: doneOn(...days) });
    expect(getMonthComparison([november], 2026, 11, TODAY, 100)?.text).toBe("Kasım'la aynı");
    expect(getMonthComparison([makeHabit()], 2026, 11, TODAY, 0)).toBeNull();
  });
});

describe('gün ve ay okunuşu', () => {
  const month: MonthSummary = { month: 2, percent: 0, tracked: 31, active: 0, isFuture: false };

  test('yapılmayanı değil planlananı anlatır', () => {
    expect(describeDay({ day: '2026-12-12', done: 0, tracked: 1 }, TODAY)).toBe('12 Aralık: 1 alışkanlık planlandı');
    expect(describeDay({ day: '2026-12-12', done: 0, tracked: 3 }, TODAY)).toBe('12 Aralık: 3 alışkanlık planlandı');
    expect(describeMonth(month)).toBe('Mart: 31 gün takip edildi');
  });

  test('en iyi ay; bütün aylar aynıysa yok', () => {
    const months = [
      { ...month, month: 1, percent: 40, active: 9 },
      { ...month, month: 2, percent: 74, active: 20 },
    ];
    expect(getBestMonth(months)).toMatchObject({ month: 2, percent: 74 });
    expect(getBestMonth([months[1]])).toBeNull();
  });
});

test('öne çıkanlar en iyiyi ve en çok yapılanı verir', () => {
  const [start, end] = ['2026-12-01', '2026-12-31'];
  const items = [
    // 2 günün 2'si
    makeHabit({ id: 'a', name: 'Yoga', createdOn: '2026-12-20', done: doneOn('2026-12-20', '2026-12-21') }),
    // 21 günün 3'ü
    makeHabit({ id: 'b', name: 'Koşu', done: doneOn('2026-12-01', '2026-12-03', '2026-12-05') }),
  ].map((habit) => ({ habit, stats: getHabitStats(habit, start, end, TODAY)! }));
  expect(getInsights(items, [], start, end, TODAY)).toMatchObject({
    best: { name: 'Yoga' },
    most: { name: 'Koşu', count: 3 },
  });
  expect(getInsights(items.slice(0, 1), [], start, end, TODAY).most).toBeNull();
});

describe('grafik notları', () => {
  test('yalnızca artış ve eşitlik yazılır', () => {
    expect(describeChange(12, 10).note).toBe('↑ %20');
    expect(describeChange(10, 10).note).toBe('Aynı');
    expect(describeChange(8, 10)).toEqual({});
    expect(describeRating(4, 3.5)).toBe('0,5 daha yüksek');
    expect(describeRating(3, 4)).toBeUndefined();
  });

  test('gelişim çizgisi gerilediyse dönemin en iyisini yazar', () => {
    const kg = (value: number) => `${value} kg`;
    expect(describeProgress([40, 45, 50], kg)).toBe('İlk 40 kg, son 50 kg');
    expect(describeProgress([40, 55, 35], kg)).toBe('En iyisi 55 kg');
    expect(describeProgress([40], kg)).toBe('40 kg');
    expect(describeProgress([], kg)).toBe('');
    // Tempoda küçük olan iyidir.
    expect(describeProgress([6, 5.5], kg, true)).toBe('İlk 6 kg, son 5.5 kg');
    expect(describeProgress([6, 5.5, 7], kg, true)).toBe('En iyisi 5.5 kg');
  });

  test('hedefe hiç ulaşılmadıysa sıfır yazılmaz', () => {
    expect(describeReached(2, 5)).toBe('Hedefe ulaşılan gün: 2 / 5');
    expect(describeReached(0, 5)).toBe('Ayrıntı için bir çubuğa dokun');
  });

  test('ruh hâli yalnızca iyileştiyse yazılır', () => {
    expect(formatRise({ name: null, before: 2, after: 3.25, count: 1 })).toBe('+1,3');
    expect(formatRise({ name: null, before: 3, after: 3, count: 1 })).toBeNull();
    expect(formatRise({ name: null, before: 4, after: 3, count: 1 })).toBeNull();
  });
});

describe('eksen yazıları', () => {
  const months = ['Oca', 'Şub', 'Mar', 'Nis'];

  test('sığarsa hepsi, sığmazsa atlayarak yazılır', () => {
    expect(thinLabels(months, 23, 1)).toEqual(months);
    expect(thinLabels(months, 17, 1)).toEqual(['Oca', '', 'Mar', '']);
    expect(thinLabels(['1', '', '', '4', '', ''], 7, 1)).toEqual(['1', '', '', '4', '', '']);
  });

  test('büyük yazıda daha seyrek yazılır', () => {
    expect(getLabelStep(21, 1)).toBe(1);
    expect(getLabelStep(21, 2)).toBe(2);
  });
});

test('özet ve kayıt metinlerinde olumsuz söz yok', () => {
  const checked =
    /^(summary\.(?!delete)|insight|trend|calendar|chart|history|daySheet|strip|workout|move|rating|mood|sleep|savings|reminder|today|heat|card|dayStrip)/;
  const negative: Record<string, RegExp> = {
    tr: /geride|yapılmadı|yapmadın|ulaşılmadı|tamamlamadın|zorlan|en zor|azaldı|daha (kısa|geç|yavaş|düşük)|bırakıldı|kötü|yeterli .*yok|hiçbir/i,
    en: /behind|not done|haven't|missed|hardest|down \{|shorter|later than|slower|lower|dropped|\bbad\b|not enough|\bnone\b/i,
  };
  const found = LANGUAGES.flatMap(({ id, messages }) =>
    Object.entries(messages as Record<string, unknown>)
      .filter(([key, value]) => checked.test(key) && negative[id]?.test(JSON.stringify(value)))
      .map(([key, value]) => `${id} ${key}: ${JSON.stringify(value)}`),
  );
  expect(found).toEqual([]);
});
