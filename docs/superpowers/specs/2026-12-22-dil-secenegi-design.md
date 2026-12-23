# Dil seçeneği — kısa tasarım

## Amaç
Uygulama App Store'da başka kullanıcılara da açılacak. Arayüzün birden çok dilde kullanılabilmesi
gerekiyor. İlk aşamada Türkçe ve İngilizce yapılacak. Kurgu, yeni bir dil eklemenin tek işi o dilin
çeviri dosyasını yazmak olacak şekilde kurulacak.

## Hedefler
- Ayarlar'da "Tema"nın altına **Dil** seçimi eklenir: Sistem / Türkçe / English. Seçim hemen
  uygulanır ve saklanır. "Sistem" telefonun dilini izler; o dil desteklenmiyorsa İngilizce kullanılır.
- Çevrilecekler: tüm ekran metinleri, erişilebilirlik etiketleri, tarih, ay ve gün adları, saat
  seçici, bildirim metinleri, hazır alışkanlık listesi, kategoriler ve şablon alanları.
- Dil değişince kurulu hatırlatıcılar yeni dilde yeniden kurulur.
- Hazır listeden eklenen alışkanlık, adını değil hazır alışkanlık kimliğini saklar. Ad ve birim
  seçili dilde gösterilir. Kullanıcı adı ya da birimi değiştirirse onun yazdığı kalır.
- iPhone'da Ayarlar > uygulama > Dil seçeneği görünür. Uygulama adı ve bildirim izni metni de
  çevrilir (`expo-localization` eklentisinde `supportedLocales`, `CFBundleAllowMixedLocalizations`
  ve `locales`). Bunlar yeni bir EAS derlemesiyle etkili olur.

## Hedef dışı
- Kullanıcının yazdığı veriler çevrilmez: alışkanlık adları, notlar, detaylara girilen metinler.
- Kayıtlı mevcut alışkanlıklar dönüştürülmez; adları olduğu gibi kalır.
- App Store sayfası (açıklama, ekran görüntüleri) bu işin dışında tutulur.
- Sağdan sola yazılan diller şimdilik desteklenmez. Kurgu bu dilleri engellemez.

## Olmaması gerekenler
- Bir dilde eksik kalan metin ekranda sessizce anahtar adıyla görünmemeli.
- Dil değişince kayıtlı hiçbir veri, seri ya da hedef hesabı değişmemeli.

## Yaklaşımlar
1. **Kendi küçük sistemimiz, JSON çeviri dosyalarıyla (seçilen).** `tr.json` kaynak dildir.
   Bir test, her dilin Türkçedeki tüm anahtarlara sahip olduğunu ve `{ad}` gibi yer tutucuların
   aynı olduğunu denetler. Tekil-çoğul ayrımı her dilin kayıt satırındaki çoğul işleviyle, ay ve gün adları
   JSON listeleriyle yapılır; çünkü iPhone'daki Hermes motorunda `Intl` eksik (ör. `formatToParts`,
   `PluralRules`) ve testlerin Node'u bunu göstermez. Ek çeviri paketi gerekmez. JSON dosyaları çeviri sitelerine ve tercümanlara
   doğrudan verilebilir.
2. **i18next + react-i18next.** Olgun bir kütüphane ve JSON dosyalarıyla çalışıyor. Ama iki paket
   ekliyor ve eksik çeviriyi kendiliğinden yakalamıyor.
3. **i18n-js (Expo rehberindeki örnek).** En basit kurulum bu. Ama eksik çeviriyi yakalamıyor;
   tekil-çoğul ve tarih desteği de zayıf.

Seçim: 1. İlk tasarımda çeviri dosyaları TypeScript olacaktı. Uygulamanın kullanıcılara açılacağı
öğrenilince, ileride tercümanlarla çalışılabilmesi için JSON'a geçildi.

## Kısıtlar
- Expo SDK 58. Telefonun dili `expo-localization` ile okunur (`npx expo install`). Bu modül
  Expo Go'da çalışır; eklenti ayarları yalnızca derlenmiş uygulamada etkili olur.
- Android'de telefon dili uygulama açıkken değişebilir. Uygulama ön plana dönünce dil yeniden okunur.
- Mevcut testler geçmeye devam etmeli. Türkçe metin bekleyen testler dili açıkça seçer.
- Açık PR #12 (EAS) de `app.json`'a dokunuyor. Hangisi sonra birleşirse çakışmayı o çözer.

## Uygulayana bırakılanlar
- Anahtar adlandırma ve dosya düzeni (önerilen yer: `src/i18n/`, diller `src/i18n/locales/` altında).
- Haftanın ilk günü: şimdilik Pazartesi kalır, dile göre değişmez.
- İngilizce çeviriyi Claude yazar; kullanıcı yayından önce bir kez göz gezdirir.
