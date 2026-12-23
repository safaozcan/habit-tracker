# Ağırlık detayları ve grafikleri: kısa tasarım

## Amaç
Detay girilen alışkanlıkların grafikleri zengin olsun; girilen her detayın grafikte bir karşılığı
bulunsun. İlk grup ağırlık antrenmanı. Buradaki ortak parçalar (kıyas, çizgi grafik, rekorlar,
dağılım) sonraki gruplarda (koşu, okuma, ders...) da kullanılacak.

Onaylanan ekran taslağı: [agirlik-taslak.png](assets/2026-12-23-agirlik-taslak.png)

## Kullanıcının kararları
- İşe ağırlıktan başlanır.
- "Son antrenmanı kopyala" kalır; ek olarak istenen bir gün de kopyalanabilir.
- Ekran taslağı uygun.
- Grafikler `react-native-svg` ile, [karşılaştırmanın](assets/2026-12-23-paketsiz-paketli.png) sağındaki
  görünümle çizilir.

## Antrenman girişi
- **Antrenman türü**, isteğe bağlı metin. Hazır seçenekler Push, Pull, Bacak; kullanıcı kendi türünü
  yazabilir, yazdığı tür sonra seçenek olarak çıkar. Seçili türe yeniden dokunmak seçimi kaldırır.
- **Süre**, isteğe bağlı, dakika.
- **Kas grubu** hareketin yanında etiket olarak durur: Göğüs, Sırt, Omuz, Kol, Bacak, Karın, Diğer.
  Hazır 26 harekette kendiliğinden gelir. Kullanıcının eklediği harekette etiket "Kas grubu seç" yazar;
  bir kez seçilince o alışkanlıkta hatırlanır. Seçmek zorunlu değildir, kaydetmeyi engellemez.
- Hareket adını değiştirme, set sayısı, set satırları, silme ve "tüm setlere uygula" bugünkü gibi kalır.

## Gün seçerek kopyalama
- "Başka bir günü kopyala" düğmesi, hareket girilmiş başka bir gün varsa görünür.
- Liste, düzenlenen gün dışındaki günleri yeniden eskiye, aylara ayırarak gösterir. En az iki farklı
  tür girilmişse üstte türe göre süzme çıkar.
- Güne dokununca hareketleri ve setleri açılır; "N hareketi kopyala" ile eklenir.
- Zaten ekli hareket ikinci kez eklenmez. Eklenecek hareket kalmadıysa düğme pasiftir.
- Tür boşsa kopyalanan günün türü de gelir. Süre kopyalanmaz.
- "Son antrenmanı kopyala" da türü aynı kurala göre getirir.

## Grafikler
Sırasıyla:
1. **Özet kutuları:** kaldırılan toplam, antrenman, set, tekrar; her birinde önceki döneme göre yüzde
   değişim. Süren dönem, önceki dönemin aynı günleriyle kıyaslanır (1–23 Aralık ile 1–23 Kasım; önceki
   ay kısaysa son gününe kadar). Kaldırılan toplam kutusunda dönem içindeki gidişi gösteren küçük çizgi
   bulunur (en az iki nokta varsa). Önceki dönemde veri yoksa değişim yazılmaz. Düşüş kırmızı gösterilmez.
2. **Hareketlerde gelişim:** hareket seçimi ve En ağır / Tahmini 1RM / Hacim seçimi olan çizgi grafik.
   Aylıkta her antrenman, yıllıkta her ay bir noktadır (ağırlık ve 1RM için en iyi, hacim için toplam).
   Noktaya dokununca tarih ve değer yazar. Çizgi yumuşak eğridir ama
   noktaların üstüne ya da altına taşmaz; altında renk geçişi vardır. Eksen sıfırdan başlamayabilir. Hiç kilo girilmemiş
   harekette ölçü "Bir sette en çok tekrar" olur ve ölçü seçimi gizlenir.
3. **Haftalara göre kaldırılan kilo** (yıllıkta aylara göre) çubuk grafik.
4. **Rekorlar:** tüm zamanlar; seçili aydan etkilenmez. En ağır set, eşitlikte tekrarı çok olan;
   kilosuz harekette en çok tekrar. En sık yapılan 5 hareket, gerisi "Tümünü göster" ile.
5. **Kas grubu başına set:** denge şekli (radar), önceki dönemin aynı günleri kesikli çizgiyle üst üste;
   altında sayıları okutan çubuklar. Grubu seçilmemiş hareketler "Diğer"e girer ve şekle katılmaz.
   Üçten az grup çalışıldıysa yalnızca çubuklar gösterilir.
6. **Antrenman türleri** (kaç antrenman) ve **son antrenmanın aynı türdeki öncekiyle kıyası.** Tür hiç
   girilmediyse ikisi de görünmez. Kıyas yalnızca iki günde de yapılan hareketleri gösterir.
7. **Süre** grafiği, süre girildiyse.
8. Bugünkü seri, yapılan gün ve haftanın günleri grafikleri en altta kalır. Günlük kilo hedefi varsa
   hedef çizgili günlük grafik de kalır.

Tahmini 1RM: tek tekrarda ağırlığın kendisi, diğerlerinde `ağırlık × (1 + tekrar / 30)` (Epley).
Tekrar arttıkça tahmin zayıfladığı için 12 tekrarı aşan setler katılmaz.

## Hedef dışı
- Diğer alışkanlıkların yeni detayları; her biri ayrı grupta ele alınır.
- Set başına zorluk puanı, dinlenme sayacı, antrenman programı.
- Uygulamanın genel görünümünün değişmesi (o iş beklemede).
- "Egzersiz yap" hazır alışkanlığının dakika ile açılması.

## Olmaması gerekenler
- Eski kayıtlar değişmemeli ya da kaybolmamalı; günlük toplam, seri ve hedef hesabı aynı kalmalı.
- Yeni alanlar yüzünden antrenman girişi zorunlu olarak uzamamalı.

## Yaklaşımlar
Hepsinde ortak detay yapısı (`templates.ts`) genişletilir; ağırlığa özel ayrı bir ekran, koşu ve okumada
aynı işi yeniden yazdıracağı için elendi.

1. **`react-native-svg` ile kendi grafiklerimiz (seçilen).** Yumuşak eğri, renk geçişi ve denge şekli
   çizilebilir. Expo SDK 58'in önerdiği sürüm 15.16.0'dır ve Expo Go'da gelir. Bedeli: daha önce
   derlenmiş bir uygulama varsa bir kez yeniden derlenmesi gerekir.
2. **Paketsiz, döndürülmüş `View`'larla.** Bağımlılık eklemez, ama eğri, renk geçişi ve denge şekli çizilemez.
3. **Hazır grafik paketi.** `react-native-gifted-charts` görünümü kendi kalıplarına bağlar;
   `victory-native` 45, Expo'nun önerdiğinden farklı bir Skia paketi ister.

Kullanıcı 2026-12-23'te ilk yolu seçti.

## Kısıtlar
- `react-native-svg`, `npx expo install` ile eklenir.
- Kayıt biçimi geriye uyumlu kalır: tür ve süre günün detay değerlerine, seçilen kas grupları
  alışkanlığa isteğe bağlı alan olarak eklenir. Dönüştürme gerekmez.
- Kas grubu kayda kimliğiyle yazılır, dile göre gösterilir. Hazır hareketin grubu kayda yazılmaz,
  adından bulunur; böylece eski antrenmanlar da sayılır.
- Bütün metinler Türkçe ve İngilizce eklenir. `Intl` kullanılmaz.
- Açık ve koyu temada, büyük yazı boyutunda ve ekran okuyucuyla çalışır.
- Hesaplar testlerle yazılır; tip denetimi, lint ve testler geçer.

## Uygulayana bırakılanlar
- Dosya düzeni, anahtar adları ve grafik bileşenlerinin sınırları.
- 26 hareketin kas grubu eşlemesi (Deadlift sırt, Romanian Deadlift ve Hip Thrust bacak, Dips göğüs,
  Face Pull omuz).
