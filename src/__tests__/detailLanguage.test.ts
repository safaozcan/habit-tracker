import { LANGUAGES, listIn, setLanguage, type ListKey } from '../i18n';
import { getRecentTexts, getTemplate, localizeDetails, type Details, type TemplateId } from '../templates';

afterEach(() => setLanguage('tr'));

const LISTS: [TemplateId, string][] = [
  ['strength', 'type'],
  ['strength', 'exercises'],
  ['run', 'type'],
  ['study', 'type'],
  ['meditation', 'type'],
  ['savings', 'source'],
];
const TEMPLATE_IDS: TemplateId[] = [
  'amount', 'strength', 'run', 'walk', 'reading', 'study', 'sleep', 'meditation', 'water', 'savings',
];

test('hazır seçeneği olan bütün alanlar denenir', () => {
  const found = TEMPLATE_IDS.flatMap((id) =>
    getTemplate(id).fields.flatMap((field) => ('options' in field && field.options ? [[id, field.key]] : [])),
  );
  expect(found).toEqual(LISTS);
});

test.each(LISTS)('%s.%s: hazır seçenekler her dilden seçili dile çevrilir', (id, key) => {
  const listKey = `template.${id}.${key}.options` as ListKey;
  const isList = getTemplate(id).fields.find((field) => field.key === key)?.kind === 'list';
  for (const { id: from } of LANGUAGES) {
    for (const { id: to } of LANGUAGES) {
      const names = listIn(from, listKey).map((name) => {
        const values = { [key]: isList ? [{ name, sets: [] }] : name };
        const value = localizeDetails({ template: id, values }, to).values[key];
        return Array.isArray(value) ? value[0].name : value;
      });
      expect(names).toEqual(listIn(to, listKey));
    }
  }
});

test('kullanıcının kendi yazdığı metin ve diğer alanlar değişmez', () => {
  const details: Details = { template: 'run', values: { type: 'Yokuş', distance: 5 } };
  expect(localizeDetails(details, 'en')).toBe(details);
  const study: Details = { template: 'study', values: { subject: 'Tekrar', type: 'Tekrar' } };
  expect(localizeDetails(study, 'en').values).toEqual({ subject: 'Tekrar', type: 'Review' });
});

test('iki dilde girilmiş koşu türleri seçeneklerde bir kez görünür', () => {
  setLanguage('en');
  const run = (type: string) => localizeDetails({ template: 'run', values: { type } }, 'en');
  const all = { '2026-12-01': run('Rahat'), '2026-12-02': run('Easy'), '2026-12-03': run('Tempolu') };
  const template = getTemplate('run');
  const field = template.fields.find(({ key }) => key === 'type');
  const options = field && 'options' in field ? (field.options ?? []) : [];
  const recent = getRecentTexts(all, template, 'type', '2026-12-04', 10);
  expect([...new Set([...options, ...recent])]).toEqual(['Easy', 'Long', 'Tempo', 'Interval']);
});
