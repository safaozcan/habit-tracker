# Alışkanlık Takibi

Expo (React Native, TypeScript) ile yazılmış, Türkçe alışkanlık takip uygulaması.
Veriler yalnızca telefonda (AsyncStorage) saklanır; uygulamanın hesabı ya da sunucusu yoktur.

## Özellikler

- Hazır listeden arayarak ya da kendin oluşturarak alışkanlık ekleme
- Ölçü birimi ve haftalık gün hedefi; istenirse miktar sormadan tek dokunuşla işaretleme
- Günlük ve haftalık seri, son 7 günün görünümü
- Aylık ve yıllık özetler; silinen alışkanlıkların geçmişi korunur, istenirse gizlenir
- Açık ve koyu tema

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
npx expo-doctor
```

Expo Go yalnızca kendi içindeki native sürümleri çalıştırır; paketleri `npm install` yerine
`npx expo install <paket>` ile ekle.

## Klasörler

- `src/app/`: sayfalar (Expo Router): Bugün ve Özet
- `src/HabitsContext.tsx`: ortak veri ve kaydetme
- `src/storage.ts`: veri biçimi ve eski kayıtların dönüştürülmesi
- `src/stats.ts`, `src/dates.ts`: özet ve seri hesapları
- `src/presets.ts`: hazır alışkanlıklar
