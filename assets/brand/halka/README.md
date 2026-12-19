# Halka uygulama logosu (Orman yeşili)

Bu klasördeki dosyalar Expo için hazırlandı. Uygulamaya eklemek için:

1. Aşağıdaki PNG'leri `assets/` içindeki aynı adlı dosyaların yerine kopyala:
   - `icon.png` (1024×1024, saydamlık yok; iOS ve genel simge)
   - `android-icon-foreground.png` (1024×1024, saydam; simge 66/108 güvenli alanda)
   - `android-icon-background.png` (1024×1024, düz #0F3D2E)
   - `android-icon-monochrome.png` (1024×1024, beyaz tek renk; Android 13+ temalı simge)
   - `splash-icon.png` (1024×1024, saydam zeminde simge)
   - `favicon.png` (48×48)
2. `app.json` içinde:
   - `expo.android.adaptiveIcon.backgroundColor` → `"#0F3D2E"`
   - splash arka plan rengi (`expo-splash-screen` eklentisi veya `expo.splash.backgroundColor`) → `"#0F3D2E"`
3. Bildirim kullanılıyorsa `expo-notifications` eklentisinde `icon` → `./assets/brand/halka/notification-icon.png` (96×96, beyaz, saydam), `color` → `"#7CE0A3"`.
4. Doğrulama: `npx expo prebuild --clean` ile yerel klasörleri yeniden üret ya da `npx expo start` ile Expo Go'da kontrol et (Expo Go kendi simgesini gösterir; gerçek simge development build'de görünür).

Renkler: zemin #0F3D2E · halka izi #1F5C47 · halka #7CE0A3 · onay #FFFFFF
SVG ana dosyaları da bu klasörde.
