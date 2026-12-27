# Telefon denemesi düzeltmeleri: karar ve uygulama planı

**Amaç:** iPhone denemesinde çıkan dört sorunu gidermek: silik kalan sayfa düğmeleri, çeviri kokan bildirim,
kartta değişmeyen haftalık hedef, su alışkanlığında işe yaramayan detay seçimi.

**Yöntem:** Üç bağımsız görev, üç ajan, ayrı dosyalar. Ajanlar commit atmaz; değişiklikler birlikte incelenip
görev görev işlenir.

## Kararlar ve elenen yollar

| Konu | Karar | Elenenler |
|---|---|---|
| Sayfa düğmeleri | 40'lık yuvarlak ikonlar: ✓ kaydet, ✕ vazgeç/kapat, ‹ geri | Koyu ya da pembe yazılı kapsül; altta büyük düğme (klavyeyle yer kaplar) |
| Bildirim | Her gün sıradaki, dilin kendi üç cümlesi | Tek cümle (göz alışır); alışkanlığa özel cümle (78 hazır alışkanlık × 2 dil) |
| Haftalık hedef | Haftanın tamamı, o hafta geçerli olan son hedefle sayılır | Gün gün ortalama (pazar günü 7'den 4'e inince kart 7 gösteriyordu) |
| Su | Tür seçimi kalkar; "Su iç" 8 bardak hedefle gelir | İçecek türü eklemek (takibi zorlaştırır) |

## Ortak kurallar

- Kayıtlar dönüştürülmez; eski kayıtlar ve yedekler aynen okunur. `water` türü tanımda kalır.
- Her metin `tr.json` ve `en.json` içindedir, en çok 46 karakter ve olumludur. `Intl` kullanılmaz.
- Yeni paket eklenmez. Kod yorumları ve test adları Türkçedir.
- `npx tsc --noEmit`, `npx expo lint` ve `npx jest` temiz geçer.

## Gözden kaçabilecekler

- Zaten hafta ortasında değiştirilmiş kayıt: güncellemeden sonra kart kendiliğinden yeni hedefi gösterir. (Görev 2)
- Geçmiş haftaya bakarken kart o haftanın günlerini yazar, bugünkü planı değil. (Görev 2)
- Türü `water` olan eski alışkanlığın adı başka türe de uyuyorsa ("Su iç ve koş") formda bir seçenek hep seçili görünür. (Görev 1)
- Miktarı kapalı gelen hazır alışkanlıkta "Miktar gir" açılınca birim hazır gelir. (Görev 3)
- Çok eski, birimi "kez" olan "Vitamin al" kaydı okunurken tek dokunuşa dönmez. (Görev 3)

## Görev 1: Sayfa düğmeleri

**Dosyalar:** `src/SheetHeader.tsx`, onu kullanan `CopyDayPicker`, `DaySheet`, `DetailSheet`, `HabitForm`, `NewHabit`,
`NoteSheet`, `OptionPicker`

- [x] `Action` tipi `{ kind: 'save' | 'cancel' | 'close' | 'back'; onPress: () => void; disabled?: boolean }` olur.
  İkonlar (Ionicons): `checkmark`, `close`, `close`, `chevron-back`.
- [x] Ekran okuyucu adı `common.save`, `common.cancel`, `common.close`, `common.back` metnidir.
- [x] Görünüm: 40×40 daire. Kaydet `theme.text` zemin, `theme.background` ikon; diğerleri `theme.card` zemin,
  `theme.text` ikon. Dokunma alanı en az 44. Kapalı kaydet soluk kalır. Başlık her durumda ortalıdır.
- [x] `HabitForm`: kayıtlı tür `water` iken tür seçenekleri görünüyorsa `amount` seçili çizilir; kayıtlı tür değişmez.

## Görev 2: Haftalık hedef

**Dosyalar:** `src/goals.ts`, `src/HabitCard.tsx`, `src/__tests__/goals.test.ts`

- [x] Önce test: 7 olan hedef Pazar 2026-12-27'de 4 yapılınca `getWeekTarget(changed, '2026-12-21')` 4,
  `getWeekTarget(changed, '2026-12-14')` 7 döner. Haftanın her günü için aynı sonuç çıkar.
- [x] `goalOn(habit, day)` hedefi günün değil, o günün haftasının pazarına göre seçer. `goalHistory` biçimi değişmez.
- [x] Günlük miktar hedefi (`dailyTargetOn`) gün gün kalır.
- [x] Kart, seçili haftanın günlerini `goalOn(...)` ile yazar.
- [x] `isScheduled` o günkü plana bakmayı sürdürür: hafta ortasında değişen plan 🔥 seriyi bozmaz. (Uygularken eklendi)

## Görev 3: Su, hazır alışkanlıklar ve metinler

**Dosyalar:** `src/templates.ts`, `src/presets.ts`, `src/reminders.ts`, `src/i18n/locales/tr.json`, `en.json`,
`src/__tests__/templates.test.ts`, `presets.test.ts`, `reminders.test.ts`

- [x] `getRelevantTemplates` `water` türünü hiçbir zaman döndürmez; kayıtlı tür `water` olsa da. "Su iç" için sonuç `[]`.
- [x] `drink-more-water` hazırında `dailyTarget: 8`. `HabitPreset` tipi `dailyTarget` alanını da taşır.
- [x] `water-first-thing`, `take-vitamins`, `take-medication` `skipAmount: true` ile gelir, birimleri değişmez.
  `isSkipAmountPreset` bu üçünü saymaz.
- [x] `reminder.body` yerine liste `reminder.bodies`; `reminderBody(day: string): string` takvim gününe göre sırayla seçer.
  - en: "You've got this today." · "Small steps add up." · "Let's make today count."
  - tr: "Sen yaparsın!" · "Damlaya damlaya göl olur." · "Aynen devam!"
- [x] en `form.notify`: "Remind me"; en `form.notifyNote`: "Skipped once you're done for the day". Türkçeleri kalır.
- [x] `form.goalChangeNote` en: "Starts this week; past weeks stay the same."
  tr: "Bu haftadan başlar, eski haftalar aynı kalır."

## Son denetim

- [x] Bütün denetimler geçer; web önizlemesinde form, not sayfası, su formu ve kart açık ve koyu görünümde bakılır.
- [ ] Tek PR açılır; telefonda denenmeden birleştirilmez.
