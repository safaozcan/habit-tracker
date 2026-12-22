# Dil seçeneği — uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Amaç:** Uygulamaya Sistem / Türkçe / English dil seçimi eklemek. Yeni bir dil eklemenin tek işi o
dilin JSON dosyasını yazmak olacak.

**Mimari:** `src/i18n/` altında küçük bir çeviri modülü bulunur. Etkin dil modül düzeyinde tutulur,
`t()` her çağrıda bu dili okur. Ekranlar `useT()` ile dile abone olur, böylece dil değişince yeniden
çizilir. Saf hesap dosyaları (`dates.ts`, `periodSummary.ts` vb.) metni çağrı anında `t()` ile üretir.
Türkçeye özgü ekler (73'ü, 2'si) mesajlardaki `{n|possessive}` biçimli yer tutucularla, dile göre
kayıtlı biçimlendiricilerden gelir. Tarihler `Intl.DateTimeFormat` ile, tekil-çoğul ayrımı
`Intl.PluralRules` ile yapılır.

**Teknolojiler:** Expo SDK 58, `expo-localization` (yeni ve tek paket), TypeScript, Jest (`jest-expo`).
Kaynak taraması için zaten kurulu olan `typescript` derleyici API'si kullanılır.

**Tasarım notu:** [docs/superpowers/specs/2026-12-22-dil-secenegi-design.md](../specs/2026-12-22-dil-secenegi-design.md)

## Genel kısıtlar

- Diller: `tr` (kaynak) ve `en`. Telefon dili desteklenmiyorsa `en` kullanılır.
- Ayarlar'daki seçenekler: `Sistem` (çevrilir), `Türkçe`, `English`. Dil adları her zaman kendi
  dilinde yazılır.
- Kullanıcı verisi çevrilmez: alışkanlık adları, notlar, detaylara girilen metinler. Kayıtlı mevcut
  alışkanlıkların adı dönüştürülmez.
- Dil değişince kayıtlı veri, seri ve hedef hesapları değişmez.
- Bir dilde eksik kalan metin ekranda anahtar adıyla görünmez. Bunu test yakalar.
- Paket kurulumu: `npx expo install expo-localization` (npm install değil).
- Her görev sonunda `npx tsc --noEmit`, `npx expo lint` ve `npm test` geçer.
- Kod yorumları Türkçe kalır (depodaki düzen). Anahtar adları İngilizce, noktalı (`settings.language`).
- Dal: `ozellik/dil-secenegi`. Commit mesajları Türkçe, sonunda
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Gözden geçirme odağı

1. **Dil ekran açıkken değişir:** `useMemo` ya da `React.memo` içinde üretilen metinler eski dilde
   kalmamalı. Metin üreten her `useMemo` bağımlılığına `language` eklenir. Task 7-9'daki tarama
   testi `useMemo` içindeki `t(` çağrılarının bağımlılıklarında `language` arar.
2. **Telefon dili `en-GB`, `tr-TR` ya da desteklenmeyen `de`:** Bölge kodu atılır; desteklenen ilk
   dil seçilir, hiçbiri yoksa `en`. Test: Task 1, `resolveLanguage`.
3. **Hazır alışkanlığın adı yalnızca büyük harf ya da boşluk farkıyla yeniden yazılır:**
   ("kitap oku ") Alışkanlık hazır kimliğini korur. Test: Task 5.
4. **İngilizcede `2,5`, `1,250.5`, `8,000` girilir:** Sırasıyla 2.5, 1250.5 ve 8000 okunur;
   Türkçedeki davranış aynı kalır. Test: Task 3.
5. **Eski kayıttaki `kez` birimi İngilizcede:** "times" görünür; "yapıldı/yapılmadı" davranışı
   (`skipAmount`) bozulmaz. Test: Task 4.

---

### Task 1: Çeviri çekirdeği

**Dosyalar:**
- Oluştur: `src/i18n/index.ts`, `src/i18n/languages.ts`, `src/i18n/grammar/tr.ts`,
  `src/i18n/locales/tr.json`, `src/i18n/locales/en.json`, `jest.setup.ts`
- Değiştir: `package.json` (`expo-localization`; jest `setupFiles: ["./jest.setup.ts"]`)
- Test: `src/__tests__/i18n.test.ts`, `src/__tests__/locales.test.ts`

**Arayüzler:**
- Üretir:
  - `type Language = 'tr' | 'en'`; `type LanguageChoice = 'system' | Language`
  - `LANGUAGES: { id: Language; label: string; tag: string }[]` (`label`: "Türkçe"/"English",
    `tag`: "tr-TR"/"en-US")
  - `resolveLanguage(choice: LanguageChoice, deviceCodes: (string | null)[]): Language`
  - `setLanguage(lang: Language): void`, `getLanguage(): Language`,
    `subscribeLanguage(listener: () => void): () => void`
  - `t(key: MessageKey, params?: Record<string, string | number>): string`
  - `tp(key: PluralKey, count: number, params?): string`: `count` otomatik olarak `{count}` olur
  - `tl(key: ListKey): string[]`
  - `useT(): { t: typeof t; tp: typeof tp; tl: typeof tl; language: Language }`
    (`useSyncExternalStore` ile)
  - `MessageKey`, `PluralKey`, `ListKey`: `tr.json`'un anahtarlarından türetilir
    (`resolveJsonModule`). Değeri dize olan anahtarlar `MessageKey`, `{ one?, other, ... }` nesnesi
    olanlar `PluralKey`, dizi olanlar `ListKey` olur.
  - `allLanguages<T>(pick: (lang: Language) => T): T[]`: bütün dillerde arama gerektiren yerler için
    (eski kayıt eşleşmesi, tür tahmini)

- [ ] **Adım 1: Paketi kur:** `npx expo install expo-localization`. `package.json`'a jest
  `setupFiles` ekle. `jest.setup.ts` dosyası `setLanguage('tr')` çağırır; böylece mevcut Türkçe testler
  değişmeden kalır.
- [ ] **Adım 2: Başarısız testleri yaz** (`i18n.test.ts`):
  - `resolveLanguage('system', ['de', 'tr'])` → `'tr'`; `('system', ['en-GB'])` → `'en'`;
    `('system', ['de'])` → `'en'`; `('system', [null])` → `'en'`; `('tr', ['en'])` → `'tr'`
  - Yer tutucu: `t` ile `{name}` doldurulur. Eksik parametre dizede `{name}` olarak kalır.
  - Biçimlendirici: tr'de `{n|possessive}` için `n: 73` → `"73'ü"`. en'de aynı yer tutucu `"73"` verir,
    çünkü kayıtlı biçimlendirici yoksa değer düz yazılır.
  - `tp`: en'de `count: 1` → tekil, `count: 5` → çoğul. `one` yoksa `other` kullanılır.
  - `setLanguage('en')`, abonelere tam bir kez haber verir; aynı dil tekrar seçilince haber vermez.
  - Bir dilde anahtar yoksa `tr` değeri döner, anahtar adı hiçbir zaman dönmez.
- [ ] **Adım 3: Başarısız testleri yaz** (`locales.test.ts`, bütün `LANGUAGES` için):
  - Her dil, `tr.json`'daki her anahtara aynı türde (dize, çoğul nesne ya da dizi) sahiptir.
  - Fazladan anahtar yoktur.
  - Yer tutucu adları kümesi (`|` sonrası hariç) tr ile aynıdır.
  - Çoğul nesnede `other` vardır. Diğer anahtarlar o dilin
    `new Intl.PluralRules(lang).resolvedOptions().pluralCategories` listesindendir.
  - Hiçbir değer boş değildir.
- [ ] **Adım 4: Çalıştır:** `npx jest src/__tests__/i18n.test.ts src/__tests__/locales.test.ts`
  → modül bulunamadığı için FAIL.
- [ ] **Adım 5: Uygula.** `periodSummary.ts`'deki Türkçe ek fonksiyonlarını (`withPossessive` ve
  benzerleri) `src/i18n/grammar/tr.ts`'ye taşı. Mevcut testler bozulmasın diye `periodSummary.ts`
  bunları oradan yeniden dışa aktarır. `languages.ts` bunları `tr` biçimlendiricileri olarak
  kaydeder. Çoğul seçimi `Intl.PluralRules` ile yapılır; bu yoksa `count === 1 ? 'one' : 'other'`
  kullanılır. Başlangıç JSON'larında şimdilik yalnızca test için gereken birkaç anahtar bulunur.
- [ ] **Adım 6: Çalıştır:** `npm test` → hepsi PASS.
- [ ] **Adım 7: Commit:** "Çeviri altyapısı"

### Task 2: Dil seçimi ayarı

**Dosyalar:**
- Değiştir: `src/storage.ts`, `src/HabitsContext.tsx`, `src/app/(tabs)/ayarlar.tsx`,
  `src/i18n/locales/*.json`
- Test: `src/__tests__/storage.test.ts`

**Arayüzler:**
- Tüketir: Task 1'deki `LanguageChoice`, `resolveLanguage`, `setLanguage`, `LANGUAGES`
- Üretir: `loadLanguageChoice(): Promise<LanguageChoice>` (anahtar `language.v1`, geçersiz ya da boş
  kayıtta `'system'`), `saveLanguageChoice(choice: LanguageChoice): Promise<void>`.
  Bağlamdaki `useHabits()` şunları da verir: `languageChoice`, `selectLanguage(choice)`, `language`.

- [ ] **Adım 1: Başarısız test:** Kaydedilen `'en'` geri okunur. Kayıt yoksa ya da `'xx'` ise
  `'system'` döner.
- [ ] **Adım 2: Çalıştır** → FAIL.
- [ ] **Adım 3: Uygula.** Tema ayarıyla (`loadThemeMode`/`saveThemeMode`) aynı düzen kullanılır.
  Dil seçimi `status === 'ready'` olmadan önce yüklenir; böylece ilk ekran doğru dilde açılır.
  Telefon dili `useLocales()` ile okunur: kod listesi
  `useLocales().map(l => l.languageCode)` olur ve Android'de uygulama ön plana dönünce tazelenir.
  Etkin dil `resolveLanguage` ile bulunur ve bir efekt içinde `setLanguage` ile uygulanır.
  Ayarlar'da "Tema"nın altına "Dil" başlığı ve `Segments` eklenir: seçenekler `t('language.system')`
  ile `LANGUAGES` etiketleri.
- [ ] **Adım 4: Çalıştır:** `npm test`, `npx tsc --noEmit` → PASS.
- [ ] **Adım 5: Commit:** "Ayarlara dil seçimi"

### Task 3: Tarih, saat ve sayılar

**Dosyalar:**
- Değiştir: `src/dates.ts`, `src/amount.ts`, `src/TimeField.tsx`, `src/DaySheet.tsx`,
  `src/app/gecmis/[id].tsx` (`toLocaleLowerCase('tr')` → etkin dilin `tag`'i)
- Test: `src/__tests__/dates.test.ts`, `src/__tests__/amount.test.ts` (yeni)

**Arayüzler:**
- `DAYS`, `DAYS_FROM_MONDAY` ve `MONTHS` sabitleri kaldırılır. Yerlerine fonksiyonlar gelir; dosyadaki
  bütün kullanımlar bunlara geçer:
  - `dayName(weekday: number, width: 'long' | 'short' | 'narrow'): string` (0 = Pazar)
  - `weekdayLabels(width): string[]` (Pazartesi'den başlar)
  - `monthName(month: number): string`
  - `formatMonthYear(month: number, year: number): string`
- `formatLong`, `formatShort` ve `formatDate` imzaları aynı kalır; içleri `Intl.DateTimeFormat`'a,
  etkin dilin `tag`'iyle geçer.
- `formatAmount(value)` ve `parseAmount(input)` imzaları aynı kalır, etkin dile göre çalışır.

- [ ] **Adım 1: Başarısız testler:**
  - en: `formatLong('2026-12-19')` → `'Saturday, December 19'`, `formatShort` → `'December 19'`,
    `weekdayLabels('short')[0]` → `'Mon'`
  - tr çıktıları mevcut testlerdeki gibi kalır (`'19 Aralık Cumartesi'`)
  - en: `formatAmount(8000)` → `'8,000'`, `formatAmount(2.5)` → `'2.5'`
  - en: `parseAmount('2,5')` → `2.5`, `('1,250.5')` → `1250.5`, `('8,000')` → `8000`, `('0')` → `null`
  - tr: mevcut örnekler (`'1.250,5'` → `1250.5`, `'2.5'` → `2.5`)
  - Her testten sonra `setLanguage('tr')` ile dil geri alınır.
- [ ] **Adım 2: Çalıştır** → FAIL.
- [ ] **Adım 3: Uygula.** `Intl` çıktısı Node'la Hermes arasında farklı çıkabilir. Bu yüzden biçim,
  `formatToParts` ile parçalardan kurulur. `TimeField`'ın `locale` değeri etkin dilin `tag`'i olur.
- [ ] **Adım 4: Çalıştır:** `npm test` → PASS.
- [ ] **Adım 5: Commit:** "Tarih ve sayıları dile göre biçimle"

### Task 4: Birimler

**Dosyalar:**
- Oluştur: `src/units.ts`
- Değiştir: `src/theme.ts` (`HABIT_UNITS` buraya taşınır), `src/HabitForm.tsx`,
  `src/HabitCharts.tsx`, `src/storage.ts`, birimi gösteren bütün bileşenler
  (`grep -rn "\.unit" src`)
- Test: `src/__tests__/units.test.ts`

**Arayüzler:**
- `UNIT_IDS = ['piece', 'times', 'minute', 'hour', 'meter', 'km', 'step', 'kg', 'gram', 'liter',
  'glass', 'page'] as const`. Sıra eski `HABIT_UNITS` sırasıdır. `type UnitId`.
- `unitId(unit: string): UnitId | null`: kimliği, ya da herhangi bir dildeki tekil/çoğul adı
  (büyük-küçük harf ve boşluk farkı gözetilmez) tanır.
- `unitLabel(unit: string, count?: number): string`: bilinen birimi etkin dilde yazar
  (`tp('unit.<id>', count)`); bilinmeyen birimi olduğu gibi döner.
- `normalizeUnit(text: string): string`: kaydederken bilinen birimin kimliğini, yoksa kırpılmış
  metni döner.
- `isTimesUnit(unit: string): boolean`: `unitId(unit) === 'times'`. Koddaki her `unit === 'kez'`
  karşılaştırması buna geçer.

- [ ] **Adım 1: Başarısız testler:** `unitId('kez')`, `('times')` ve `(' Times ')` → `'times'`;
  `unitId('sayfa')` → `'page'`; `unitId('tekrar')` → `null`. en'de `unitLabel('kez', 5)` → `'times'`,
  `unitLabel('sayfa', 5)` → `'pages'`, `unitLabel('sayfa', 1)` → `'page'`; tr'de
  `unitLabel('page', 5)` → `'sayfa'`; `unitLabel('tekrar')` → `'tekrar'`. Eski `{ unit: 'kez' }` kaydı
  `upgrade` sonrası `skipAmount` değerini önceki gibi alır (`storage.test.ts`'deki mevcut örnek,
  dil en iken de geçer).
- [ ] **Adım 2: Çalıştır** → FAIL.
- [ ] **Adım 3: Uygula.** Formdaki birim çipleri `UNIT_IDS` üzerinden `unitLabel` ile gösterilir.
  Kaydederken `normalizeUnit` kullanılır; boş birim `'times'` olur. Kayıtlı veri dönüştürülmez.
- [ ] **Adım 4: Çalıştır:** `npm test` → PASS.
- [ ] **Adım 5: Commit:** "Birimleri dile göre göster"

### Task 5: Hazır alışkanlıklar

**Dosyalar:**
- Değiştir: `src/presets.ts`, `src/storage.ts` (`Habit`, `HabitDraft`), `src/NewHabit.tsx`,
  `src/HabitForm.tsx`, `src/i18n/locales/*.json`
- Oluştur: `src/habitName.ts`
- Test: `src/__tests__/presets.test.ts` (yeni), `src/__tests__/storage.test.ts`

**Arayüzler:**
- Her `HabitPreset`'e kalıcı bir `id` eklenir: İngilizce, kebab-case, örneğin `meditate`, `read-book`.
  Bu kimlik kayıtlarda saklandığı için **hiçbir zaman değiştirilmez**. Hazır alışkanlıklarda `name`
  ve `keywords` alanları kalkar. Metinler `preset.<id>.name` ve `preset.<id>.keywords` anahtarlarına,
  kategoriler `presetCategory.<id>` anahtarlarına taşınır. `unit` artık bir `UnitId`'dir.
- `Habit` ve `HabitDraft` tiplerine `presetId?: string` eklenir. Anlamı: adı hazır alışkanlığı izler.
  `name` alanı her kayıtta yine dolu tutulur (kaydetme anındaki ad).
- `habitName(habit: Pick<Habit, 'name' | 'presetId'>): string` (`src/habitName.ts`): bilinen
  `presetId` için etkin dildeki adı, yoksa `habit.name`'i döner.
- `presetName(id: string): string | null`
- `searchPresets(query)` imzası aynı kalır; arama etkin dildeki ad ve anahtar kelimelerde yapılır.
- `isSkipAmountPreset` ve `getPresetTemplate` eski kayıtları Türkçe adlarıyla tanır. Eşleştirme
  `tr.json`'dan yapılır, çünkü eski kayıtlar hep Türkçedir.

- [ ] **Adım 1: Başarısız testler:**
  - Bütün preset kimlikleri tekildir ve her biri için iki dilde de `name` anahtarı vardır.
  - `habitName({ name: 'Kitap oku', presetId: 'read-book' })`, en'de `'Read a book'` döner.
    `presetId` olmadan `'Kitap oku'` döner. Bilinmeyen `presetId` için `name` döner.
  - `resolvePresetId(presetId, typedName)` (`src/habitName.ts`): yazılan ad, hazır adla `isSameName`
    ise kimliği korur; değilse `undefined` döner. Örnekler: `('read-book', 'kitap oku ')` →
    `'read-book'`; `('read-book', 'Roman oku')` → `undefined`.
  - en'de `searchPresets('book')` sonucunda `read-book` bulunur.
  - Eski kayıtların yükseltilmesi (`storage.test.ts`'deki mevcut örnekler) dil en iken de aynı
    sonucu verir.
- [ ] **Adım 2: Çalıştır** → FAIL.
- [ ] **Adım 3: Uygula.** Mevcut Türkçe adlar ve anahtar kelimeler `tr.json`'a taşınır, İngilizceleri
  `en.json`'a yazılır. Form açılırken ad alanı `habitName(habit)` ile dolar. Kaydederken
  `presetId: resolvePresetId(...)` kullanılır. Hazır listeden seçilen alışkanlık kimliğiyle gelir.
  Aynı adlı alışkanlık denetimi gösterilen adları (`habitName`) karşılaştırır.
- [ ] **Adım 4: Çalıştır:** `npm test` → PASS.
- [ ] **Adım 5: Commit:** "Hazır alışkanlıkları çevir"

### Task 6: Detay türleri (şablonlar)

**Dosyalar:**
- Değiştir: `src/templates.ts`, `src/i18n/locales/*.json`
- Test: `src/__tests__/templates.test.ts` (yeni)

**Arayüzler:**
- `TEMPLATES` alanlarındaki `label`, `itemLabel`, `placeholder`, `groupLabel` ve `options` değerleri
  anahtarlara taşınır: `template.<templateId>.<fieldKey>.label` ve benzerleri; `options` bir `ListKey`
  olur. Alan `key` değerleri kayıtlarda saklandığı için değişmez.
- `getTemplate` ve `getRelevantTemplates` imzaları aynı kalır. Tür tahmininde anahtar kelimeler
  bütün dillerden toplanır (`allLanguages`). Böylece İngilizce adlı bir alışkanlık Türkçe arayüzde de
  doğru türü önerir.

- [ ] **Adım 1: Başarısız testler:** Dil tr iken `getRelevantTemplates('Run', 'amount')` ve dil en iken
  `('Koşu', 'amount')`, ikisi de `run` türünü içerir. en'de koşu türünün mesafe alanının etiketi
  İngilizcedir.
- [ ] **Adım 2: Çalıştır** → FAIL.
- [ ] **Adım 3: Uygula.**
- [ ] **Adım 4: Çalıştır:** `npm test` → PASS.
- [ ] **Adım 5: Commit:** "Detay türlerini çevir"

### Task 7: Ekran metinleri — Bugün ve kartlar

**Bu görevin dosya grubu:** `src/app/(tabs)/index.tsx`, `src/app/(tabs)/_layout.tsx`,
  `HabitCard`, `CardFill`, `cardParts`, `CheckButton`, `DayCircle`, `dayGroups`, `DaySheet`,
  `DayStrip`, `DetailSheet`, `ItemCard`, `NoteSheet`, `OtherHabits`, `HabitStripRow`, `HabitStrips`,
  `quickAdd`, `Toggle`, `Segments`, `ProgressRing`

**Dosyalar:** yukarıdaki grup ve `src/i18n/locales/*.json`. Test: `src/__tests__/hardcodedText.test.ts`
(Task 7'de oluşturulur; Task 8 ve 9 kapsamına kendi dosyalarını ekler).

**Arayüzler:** Task 1'deki `useT`, Task 3'teki tarih fonksiyonları, Task 4'teki `unitLabel`,
Task 5'teki `habitName`. Mevcut dışa açık fonksiyonların imzaları değişmez; ekranda kullanıcıya
gösterilen her `habit.name`, `habitName(habit)` olur.

- [ ] **Adım 1: Başarısız tarama testi.** `typescript` derleyici API'siyle (`ts.createSourceFile`)
  gruptaki dosyalar taranır. Şu düğümlerde Türkçe harf (`[çğıöşüÇĞİÖŞÜ]`) bulunursa test başarısız
  olur: `StringLiteral`, `NoSubstitutionTemplateLiteral`, şablon parçaları ve `JsxText`. Yorumlar
  düğüm olmadığı için kendiliğinden atlanır. `src/i18n/**` ve `src/__tests__/**` kapsam dışıdır.
  Tek izinli istisna, `presets.ts`'deki `fold` fonksiyonunun harf eşlemesidir. Testin ikinci kısmı
  şudur: gövdesinde `t(`/`tp(`/`tl(` çağrısı ya da gösterim fonksiyonu (`formatLong` vb.) bulunan
  `useMemo`'nun bağımlılık dizisinde `language` olmalıdır.
- [ ] **Adım 2: Çalıştır** → FAIL ve bulunan metinlerin listesi.
- [ ] **Adım 3: Metinleri anahtarlara taşı.** Erişilebilirlik etiketleri dahildir. Türkçe metin
  `tr.json`'a aynen geçer, İngilizcesi `en.json`'a yazılır. Ek gerektiren yerler `{x|<formatter>}`
  kullanır. Metni birleştirerek cümle kurulmaz; cümlenin tamamı tek bir anahtar olur. Sayı içeren
  ifadeler `tp` ile yazılır.
- [ ] **Adım 4: Çalıştır:** `npm test`, `npx tsc --noEmit`, `npx expo lint` → PASS.
  Mevcut Türkçe testler değiştirilmeden geçmelidir; çıktı değiştiyse bu bir hatadır.
- [ ] **Adım 5: Commit:** "Ekran metinlerini çevir: <grup>"

Task 9 sonunda tarama testinin kapsamı `src/**/*.{ts,tsx}` olur (`notifications.ts` ve `reminders.ts` Task 10'a kadar hariç).

### Task 8: Ekran metinleri — Özet ve grafikler

**Bu görevin dosya grubu:** `src/app/(tabs)/ozet.tsx`, `periodSummary`, `stats`, `charts`,
  `BarChart`, `HabitCharts`, `HeatLegend`, `InsightCards`, `MonthCalendar`, `YearGrid`, `YearTrend`,
  `records`, `goals`

**Dosyalar:** yukarıdaki grup ve `src/i18n/locales/*.json`. Test: `src/__tests__/hardcodedText.test.ts`
(Task 7'de oluşturulur; Task 8 ve 9 kapsamına kendi dosyalarını ekler).

**Arayüzler:** Task 1'deki `useT`, Task 3'teki tarih fonksiyonları, Task 4'teki `unitLabel`,
Task 5'teki `habitName`. Mevcut dışa açık fonksiyonların imzaları değişmez; ekranda kullanıcıya
gösterilen her `habit.name`, `habitName(habit)` olur.

- [ ] **Adım 1: Başarısız tarama testi.** `typescript` derleyici API'siyle (`ts.createSourceFile`)
  gruptaki dosyalar taranır. Şu düğümlerde Türkçe harf (`[çğıöşüÇĞİÖŞÜ]`) bulunursa test başarısız
  olur: `StringLiteral`, `NoSubstitutionTemplateLiteral`, şablon parçaları ve `JsxText`. Yorumlar
  düğüm olmadığı için kendiliğinden atlanır. `src/i18n/**` ve `src/__tests__/**` kapsam dışıdır.
  Tek izinli istisna, `presets.ts`'deki `fold` fonksiyonunun harf eşlemesidir. Testin ikinci kısmı
  şudur: gövdesinde `t(`/`tp(`/`tl(` çağrısı ya da gösterim fonksiyonu (`formatLong` vb.) bulunan
  `useMemo`'nun bağımlılık dizisinde `language` olmalıdır.
- [ ] **Adım 2: Çalıştır** → FAIL ve bulunan metinlerin listesi.
- [ ] **Adım 3: Metinleri anahtarlara taşı.** Erişilebilirlik etiketleri dahildir. Türkçe metin
  `tr.json`'a aynen geçer, İngilizcesi `en.json`'a yazılır. Ek gerektiren yerler `{x|<formatter>}`
  kullanır. Metni birleştirerek cümle kurulmaz; cümlenin tamamı tek bir anahtar olur. Sayı içeren
  ifadeler `tp` ile yazılır.
- [ ] **Adım 4: Çalıştır:** `npm test`, `npx tsc --noEmit`, `npx expo lint` → PASS.
  Mevcut Türkçe testler değiştirilmeden geçmelidir; çıktı değiştiyse bu bir hatadır.
- [ ] **Adım 5: Commit:** "Ekran metinlerini çevir: <grup>"

Task 9 sonunda tarama testinin kapsamı `src/**/*.{ts,tsx}` olur (`notifications.ts` ve `reminders.ts` Task 10'a kadar hariç).

### Task 9: Ekran metinleri — Form, geçmiş ve ayarlar

**Bu görevin dosya grubu:** `HabitForm`, `NewHabit`, `OptionPicker`, `ReminderFields`,
  `TimeField`, `src/app/gecmis/[id].tsx`, `src/app/(tabs)/ayarlar.tsx`, `src/app/paletler.tsx`,
  `src/app/_layout.tsx`, `PalettePicker`, `palettes` (`palette.<id>`), `theme`/`habitColors`
  (her renge bir `id` eklenir ve adı `color.<id>` anahtarından gelir), `storage`

**Dosyalar:** yukarıdaki grup ve `src/i18n/locales/*.json`. Test: `src/__tests__/hardcodedText.test.ts`
(Task 7'de oluşturulur; Task 8 ve 9 kapsamına kendi dosyalarını ekler).

**Arayüzler:** Task 1'deki `useT`, Task 3'teki tarih fonksiyonları, Task 4'teki `unitLabel`,
Task 5'teki `habitName`. Mevcut dışa açık fonksiyonların imzaları değişmez; ekranda kullanıcıya
gösterilen her `habit.name`, `habitName(habit)` olur.

- [ ] **Adım 1: Başarısız tarama testi.** `typescript` derleyici API'siyle (`ts.createSourceFile`)
  gruptaki dosyalar taranır. Şu düğümlerde Türkçe harf (`[çğıöşüÇĞİÖŞÜ]`) bulunursa test başarısız
  olur: `StringLiteral`, `NoSubstitutionTemplateLiteral`, şablon parçaları ve `JsxText`. Yorumlar
  düğüm olmadığı için kendiliğinden atlanır. `src/i18n/**` ve `src/__tests__/**` kapsam dışıdır.
  Tek izinli istisna, `presets.ts`'deki `fold` fonksiyonunun harf eşlemesidir. Testin ikinci kısmı
  şudur: gövdesinde `t(`/`tp(`/`tl(` çağrısı ya da gösterim fonksiyonu (`formatLong` vb.) bulunan
  `useMemo`'nun bağımlılık dizisinde `language` olmalıdır.
- [ ] **Adım 2: Çalıştır** → FAIL ve bulunan metinlerin listesi.
- [ ] **Adım 3: Metinleri anahtarlara taşı.** Erişilebilirlik etiketleri dahildir. Türkçe metin
  `tr.json`'a aynen geçer, İngilizcesi `en.json`'a yazılır. Ek gerektiren yerler `{x|<formatter>}`
  kullanır. Metni birleştirerek cümle kurulmaz; cümlenin tamamı tek bir anahtar olur. Sayı içeren
  ifadeler `tp` ile yazılır.
- [ ] **Adım 4: Çalıştır:** `npm test`, `npx tsc --noEmit`, `npx expo lint` → PASS.
  Mevcut Türkçe testler değiştirilmeden geçmelidir; çıktı değiştiyse bu bir hatadır.
- [ ] **Adım 5: Commit:** "Ekran metinlerini çevir: <grup>"

Task 9 sonunda tarama testinin kapsamı `src/**/*.{ts,tsx}` olur (`notifications.ts` ve `reminders.ts` Task 10'a kadar hariç).

### Task 10: Hatırlatıcılar

**Dosyalar:**
- Değiştir: `src/reminders.ts`, `src/notifications.ts`, `src/HabitsContext.tsx`
- Test: `src/__tests__/reminders.test.ts`

**Arayüzler:**
- `Reminder` tipine `body: string` eklenir. `title` = `` `${emoji} ${habitName(habit)}` ``.
  `id` = `` `reminder|${habitId}|${day}|${time}|${title}|${body}` ``. Dil değişince kimlik de
  değişir; mevcut eşitleme eski bildirimi iptal edip yenisini kurar.
- `useReminders(habits, language)`: `language`, efekt bağımlılıklarına eklenir.
- Android kanal adı (`t('reminder.channel')`), her eşitlemede `setNotificationChannelAsync` ile
  güncellenir.

- [ ] **Adım 1: Başarısız testler:** Aynı alışkanlık için tr ve en'de üretilen hatırlatıcıların
  `id`'leri farklıdır. en'de `body` İngilizcedir. `presetId`'li alışkanlığın başlığı etkin dildeki
  adı taşır. Mevcut testlerdeki id beklentileri yeni biçime güncellenir.
- [ ] **Adım 2: Çalıştır** → FAIL.
- [ ] **Adım 3: Uygula.**
- [ ] **Adım 4: Çalıştır:** `npm test` → PASS.
- [ ] **Adım 5: Commit:** "Hatırlatıcıları dile göre kur"

### Task 11: Telefon ayarları, uygulama adı ve belge

**Dosyalar:**
- Değiştir: `app.json`, `README.md`
- Oluştur: `assets/locales/tr.json`, `assets/locales/en.json`

- [ ] **Adım 1:** `app.json`'a şunları ekle:
  `["expo-localization", { "supportedLocales": { "ios": ["tr", "en"], "android": ["tr", "en"] } }]`,
  `ios.infoPlist.CFBundleAllowMixedLocalizations: true` ve
  `"locales": { "tr": "./assets/locales/tr.json", "en": "./assets/locales/en.json" }`.
  Dosyalar `{ "ios": { "CFBundleDisplayName": … }, "android": { "app_name": … } }` biçimindedir:
  "Alışkanlık Takibi" ve "Habit Tracker".
- [ ] **Adım 2:** README'ye "Yeni dil ekleme" bölümü yaz: (1) `src/i18n/locales/<kod>.json`
  dosyasını `tr.json`'dan kopyalayıp çevir, (2) `src/i18n/languages.ts`'ye bir satır ekle, gerekiyorsa
  dil biçimlendiricilerini yaz, (3) `app.json`'daki `supportedLocales` ve `locales` listelerine dili
  ekle, (4) `npm test` eksikleri gösterir, (5) değişikliğin telefonda görünmesi için yeni bir EAS
  derlemesi gerekir.
- [ ] **Adım 3: Çalıştır:** `npx expo-doctor`, `npx tsc --noEmit`, `npx expo lint`, `npm test` → PASS.
- [ ] **Adım 4: Commit:** "Uygulama adı ve telefon dil ayarı"

### Task 12: Son kontrol ve PR

- [ ] `npx expo start` ile uygulamayı aç. Dili Ayarlar'dan değiştir. Bugün, Özet, Geçmiş ve Form
  ekranlarının çevrildiğini, dil değişince açık ekranın yenilendiğini kontrol et. Tarih ve gün
  adlarının Hermes'te doğru çıktığını doğrula.
- [ ] PR'ı Türkçe aç. Açıklamaya kullanıcının telefonda deneyeceği maddeleri yaz: dil değiştirme,
  hazır alışkanlığın adının değişmesi, kendi alışkanlığının adının değişmemesi, bir hatırlatıcının
  yeni dilde gelmesi. iPhone dil ayarıyla uygulama adının ancak yeni bir EAS derlemesinde görüneceğini
  ve PR #12 ile `app.json`'da çakışma olabileceğini not et. Birleştirme kullanıcı onayıyla yapılır.
