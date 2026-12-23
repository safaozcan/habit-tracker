# Alışkanlık Takibi

Expo (React Native, TypeScript) ile yazılmış, Türkçe alışkanlık takip uygulaması.
Veriler yalnızca telefonda (AsyncStorage) saklanır; uygulamanın hesabı ya da sunucusu yoktur.
Gizlilik politikası: [Türkçe](GIZLILIK.md), [English](PRIVACY.md)

## Özellikler

- Kategorilere ayrılmış hazır listeden arayarak ya da kendin oluşturarak alışkanlık ekleme
- Aynı alışkanlık iki kez eklenemez; silinmiş olan eski kayıtlarıyla geri getirilebilir
- Tek dokunuşla işaretleme; isteğe bağlı miktar ve detay (antrenman, koşu, kitap, su)
- Haftalık hedef: haftada kaç gün ya da belirli günler (Pzt, Çar, Cum); değişince eski dönemler korunur
- Karttaki + düğmesiyle miktarı tek dokunuşla artırma (örn. her dokunuşta 1 bardak)
- Ölçü birimi ve isteğe bağlı günlük hedef; gün, hedefe ulaşınca kendiliğinden yapıldı sayılır. Hedef değişince önceki günler eski hedefiyle kalır
- Geçmiş: aylık takvim, detayları düzenleme, unutulan günü ekleme
- Her alışkanlığa isteğe bağlı hatırlatıcı, her gün aynı ya da güne göre ayrı saatte; o gün işaretlendiyse bildirim gelmez
- Tatil ya da hastalıkta ara verme; o günler hedefi düşürmez, serileri bozmaz
- Her güne kısa not; gün yapılmamış olsa da yazılabilir
- Kartları basılı tutup sürükleyerek sıralama
- Belirli günlere kurulan alışkanlıkların kartı yalnızca o günlerde çıkar; diğerleri sayfanın altında kapalı bir listededir
- Günün kaç alışkanlığının tamamlandığı başlıkta, geçmiş günlerinki şeritteki halkalarda görünür
- Ana ekranda son 7 gün; geriye kaydırıp eski bir günü seçerek işaretleme
- Günlük ve haftalık seri; istenirse kartlarda seçili günün haftası, Pazartesiden Pazara
- Aylık özet: önceki ayla karşılaştırma, günlerin yoğunluk takvimi, içgörüler ve alışkanlık şeritleri
- Yıllık özet: önceki yılla karşılaştırma, yıl ızgarası, ay ay hedef yüzdesi ve yıla özel içgörüler
- Silinen alışkanlıkların geçmişi korunur, istenirse gizlenir ya da tamamen silinir
- Her alışkanlık için aylık ve yıllık grafikler (haftalık düzen, miktar, hareket gelişimi, kitaplar)
- Ana ekrandaki kartlarda nelerin görüneceğini seçme (bütün kartlar için ortak)
- Seçilebilen, her biri 20 renkli 8 tema; sistem, açık ve koyu görünüm

## Çalıştırma

```bash
npm install
npx expo start
```

Terminaldeki QR kodu telefondaki Expo Go (SDK 58) ile okut. Telefon ve bilgisayar aynı
Wi-Fi ağında olmalı.

## Kontroller

```bash
npx tsc --noEmit
npx expo lint
npm test
npx expo-doctor
```

Expo Go yalnızca kendi içindeki native sürümleri çalıştırır; paketleri `npm install` yerine
`npx expo install <paket>` ile ekle.

## Çalışma düzeni

`main` her zaman çalışan sürümdür; doğrudan commit yapılmaz.

1. `main`'den kısa ömürlü bir dal açılır: `ozellik/...`, `duzeltme/...` ya da `altyapi/...`
2. Değişiklik PR olarak açılır; GitHub Actions yukarıdaki kontrolleri çalıştırır.
3. Telefonda denendikten sonra squash merge ile birleştirilir, dal silinir.

## Klasörler

- `src/app/`: sayfalar (Expo Router): Bugün, Özet, Ayarlar, Renk paletleri ve Geçmiş
- `src/templates.ts`: detay türleri; yeni tür eklemek için buraya bir kayıt ekle
- `src/DetailSheet.tsx`: detay girişi (alanları şablondan çizer)
- `src/HabitsContext.tsx`: ortak veri ve kaydetme
- `src/storage.ts`: veri biçimi ve eski kayıtların dönüştürülmesi
- `src/dayGroups.ts`: ana ekranda hangi günde hangi kartların çıkacağı
- `src/goals.ts`: haftalık hedef, belirli günler, hedef geçmişi ve ara verme
- `src/reminders.ts`, `src/notifications.ts`: hangi günlere bildirim kurulacağı ve telefona kurulması
- `src/stats.ts`, `src/dates.ts`: özet ve seri hesapları
- `src/periodSummary.ts`: aylık ve yıllık özetin hesapları; `src/InsightCards.tsx`,
  `src/HabitStripRow.tsx`: ikisinin ortak bölümleri
- `src/MonthCalendar.tsx`, `src/DaySheet.tsx`: aylık özet; `src/YearGrid.tsx`, `src/YearTrend.tsx`: yıllık özet
- `src/charts.ts`, `src/HabitCharts.tsx`, `src/BarChart.tsx`: grafik verileri ve çizimi
- `src/palettes.ts`, `src/habitColors.ts`: renk paletleri ve alışkanlık kartı renkleri
- `src/presets.ts`: hazır alışkanlıklar
- `src/__tests__/`: seri, yüzde, özet ve kayıt dönüşümü testleri

## Yeni dil ekleme

Uygulama Sistem / Türkçe / English seçeneklerini sunar. Başka bir dil eklemek için (örnek kod: `de`):

1. `src/i18n/locales/tr.json` dosyasını `src/i18n/locales/de.json` olarak kopyalayıp çevir.
   Anahtarlar ve `{n}` gibi yer tutucular aynı kalır. Ay ve gün adları (`dates.*` listeleri),
   sayı ayraçları (`number.*`) ve tarih kalıpları da bu dosyadadır; ayların tamlama (-i/-in) gibi
   halleri gerekiyorsa çevirmen kalıplar ve listelerle çözebilir.
2. `src/i18n/languages.ts` içindeki `LANGUAGES` listesine dilin tek satırını ekle: JSON import'u,
   çoğul işlevi (`plural`) ve gerekiyorsa biçimlendiriciler (`formatters`; ek kuralları
   `src/i18n/grammar/` altına yazılır). Başka kayıt yeri yok.
3. `app.json` içindeki `expo-localization` eklentisinin `supportedLocales` listelerine ve `locales`
   alanına dili ekle; uygulama adı için `assets/locales/de.json` dosyasını `tr.json` gibi doldur.
4. `npm test` çalıştır; eksik ya da fazla anahtarlar testlerde görünür.
5. Telefon ayarlarındaki uygulama dili seçeneği ve uygulama adı native derlemeyle gelir; görmek için
   yeni bir EAS derlemesi gerekir.
