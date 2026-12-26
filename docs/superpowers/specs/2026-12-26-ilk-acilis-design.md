# Açılış animasyonu, ilk kurulum ve sekme geçişi: kısa tasarım

**Amaç:** Uygulamayı mağazadan ilk kez indiren biri özenli bir açılış görsün, rengini ve kart ayarlarını baştan
seçsin, kaybolmasın. Sürüm 1 yayınlanmadan önce biter.

## Bugünkü durum
- Açılış resmi kaybolunca, kayıtlar okunurken kısa süre dönen bir simge görünebiliyor.
- Alttaki üç sekme arasında geçiş animasyonu yok. Geçmiş, palet sayfası ve formlar zaten kayarak açılıyor.
- Yeni kullanıcı boş bir Bugün sayfasıyla karşılaşıyor; paletlerden ve kart ayarlarından haberi olmuyor.

## 1. Açılış animasyonu
- Açılış resmindeki logo yerinde kalır; halka 0,4 saniyede tamamlanır, tik hafifçe büyüyüp oturur, yeşil zemin
  silinerek sayfa görünür. Toplam yaklaşık 1 saniye.
- Uygulama baştan her açıldığında oynar; arka plandan dönünce oynamaz.
- Kayıtlar bu sırada okunur ve dönen simgenin yerini animasyon alır. Okuma uzarsa tamamlanmış halka bekler.
- Kayıtlar okunamazsa animasyon yine kapanır ve bugünkü hata ekranı görünür; hata hiçbir zaman örtülmez.

## 2. İlk kurulum
İki adım. Seçimler anında uygulanır ve Ayarlar'daki seçimlerle aynı yere kaydedilir.

| | 1. adım | 2. adım |
|---|---|---|
| Başlık | Hoş geldin 👋 / Rengini seç 🎨 | Kartında ne olsun? 👀 |
| İçerik | Sistem, Açık, Koyu; altında kaydırılan sekiz palet | Örnek kart; altında dört aç/kapa ayarı |
| Alt | Devam | "Sonra Ayarlar'dan değiştirebilirsin." ve Başla 🎉 |
| Üst | 1 / 2, Geç | Geri, 2 / 2, Geç |

- **Kime görünür:** hiç alışkanlığı olmayan (silinmişler de sayılır) ve kurulumu daha önce bitirmemiş kişiye. Var olan
  kullanıcı görmez.
- **Ne zaman biter:** "Başla" ya da "Geç" ile; bir daha çıkmaz. Yarıda kapatılırsa sonraki açılışta 1. adımdan
  başlar, yapılan seçimler durur.
- "Geç" o ana kadarki seçimleri geri almaz.
- Kurulumun bittiği okunamazsa kurulum gösterilmez; kimse iki kez karşılaşmasın.
- Örnek kart gerçek kart bileşenidir (📚 Kitap oku, 🔥 ve 🏆 serileriyle). Dokunulmaz, kaydedilmez, sayılmaz.
- Kurulumdan sonra bugünkü boş Bugün sayfası ve "+ ile ekle" yazısı görünür.
- Dil sorulmaz, telefondan alınır ve sonraki açılışlarda da öyle kalır. Bildirim izni istenmez; ilk hatırlatıcıda istenmeye devam eder.
- Kurulumun bittiği bilgisi yedek dosyasına girmez.

## 3. Sekme geçişi
Sayfa, dokunulan sekmenin yönünden hafifçe kayarak gelir. Bugün açıkken "+" düğmesi aynen çalışır.

## Ortak kurallar
- **Hareketi azalt:** telefonda açıksa halka ve kayma oynamaz; logo kısa bir solmayla kapanır, sekmeler anında değişir.
- Metinler Türkçe ve İngilizce, kısa ve olumlu. Küçük telefonda ve büyük yazıda içerik kayar, alttaki düğme hep görünür.
- Ekran okuyucu: adım başlığı başlık olarak okunur, örnek kart atlanır.
- Yeni paket yok.

## Nasıl yapılır
- `src/app/_layout.tsx`: yerel açılış resmi, aynı görünümdeki `src/Opening.tsx` çizilince kapatılır
  (`preventAutoHideAsync` ve `hide`). Halka `react-native-svg` ve Reanimated ile çizilir.
- `src/Setup.tsx`: kurulum, sekmelerin yerine gösterilir (bugünkü yükleniyor ekranının yöntemi). `Segments`,
  `PalettePicker`, `HabitCard` ve `Toggle` aynen kullanılır; kart ayarları listesi Ayarlar ile ortak bir bileşene taşınır.
- `src/storage.ts` ve `src/HabitsContext.tsx`: kurulumun bittiği bilgisi ve kime gösterileceği kuralı.
- `src/app/(tabs)/_layout.tsx`: sekmelerin `animation: 'shift'` seçeneği.

## Yaklaşımlar
1. **Seçtiren iki adımlı kurulum (seçilen):** kısa, sonucu hemen görülüyor, hazır bileşenleri kullanıyor. "+" düğmesini
   ve geçmişi anlatmaz.
2. Sayfaların üstünde baloncuklu tur: her şeyi anlatır, ama çoğu kişi okumadan geçer ve sayfalar değiştikçe bakım ister.
3. Hazır video ya da Lottie açılışı: yeni paket ve dosya ister; logodaki halka kodla çizilebildiği için gereksiz.

## Denetim
- Birim testi: kurulumun kime gösterileceği (yeni, var olan, bitirmiş, okunamayan kayıt), dilin ikinci
  açılışta korunduğu ve örnek kartın haftanın her günü aynı serileri gösterdiği.
- Web derlemesinde iki dil, açık ve koyu görünüm, Gece teması (açık görünümde de koyudur) ve küçük ekran.
- Lint, tip denetimi ve bütün testler.
- Açılış resminden animasyona geçiş Expo Go'da görünmez; TestFlight sürümünde iPhone'da denenir.

## Hedef dışı
Alışkanlık seçtirme adımı, tanıtım turu, dil sorusu, kurulumu yeniden gösterme düğmesi, kurulumdan yedek yükleme
(Ayarlar'da duruyor).

## Sıra
Kurulum tema seçimini gösterdiği ve aynı dosyalara dokunduğu için arayüz düzeltmeleri ile yeni tema renklerinden sonra,
kendi dalında ve kendi PR'ında yapılır.
