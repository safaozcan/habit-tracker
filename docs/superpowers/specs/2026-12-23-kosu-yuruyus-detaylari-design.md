# Koşu ve yürüyüş detayları: kısa tasarım ve plan

**Amaç:** Detaylı alışkanlıklar işinin ikinci grubu. Girilen her detayın grafikte bir karşılığı olsun.
Onaylanan taslak: [kosu-yuruyus-taslak.png](assets/2026-12-23-kosu-yuruyus-taslak.png)

## Giriş
- **Koşu:** mesafe, süre ve isteğe bağlı koşu türü (Rahat, Uzun, Tempolu, İnterval ya da kendi yazdığı).
  Süre dakika ve saniye kutularıyla girilir ("32:06"); sayı klavyesinde iki nokta olmadığı için iki kutudur.
  Kayıtta dakika olarak saklanır, eski kayıtlar geçerli kalır.
- **Yürüyüş** (yeni detay türü): süre, mesafe, adım. Alışkanlığın birimi hangisiyse (dakika, km, adım) o alan
  başa gelir ve günün toplamıdır; diğerleri isteğe bağlıdır. "Yürü" ve "10.000 adım at" bu türle açılır.
  Birim bu üçüyle sınırlıdır. Kayıtlı alışkanlık dönüştürülmez; düzenleme ekranından seçilir ve birimi korunur.
- Mesafe ve süre yazılınca tempo hesaplanıp gösterilir.

## Grafikler
1. Özet kutuları: ana ölçü, kayıt sayısı, girilen diğer ölçüler, ortalama tempo; önceki dönemin aynı günleriyle kıyas.
   Tempo farkı "23 sn daha hızlı" diye yazılır.
2. Gelişim çizgisi: tempo, mesafe, süre, adım (girilmiş olanlar); tür girildiyse türe göre süzülür. Tempoda yukarısı
   hızlıdır. Yıllıkta her nokta ayın ortalamasıdır.
3. Haftalara (yıllıkta aylara) göre ana ölçü. Günlük hedef varsa ay görünümünde hedef çizgili günlük grafik.
4. Rekorlar, tüm zamanlar. Koşu: en uzun, en hızlı (5 km ve üstü, 10 km ve üstü; koşunun ortalama temposu), en çok
   koşulan hafta. Yürüyüş: en çok adım, en uzun mesafe ve süre.
5. Koşu türleri ve son koşunun aynı türdeki öncekiyle kıyası.
6. Bugünkü seri, yapılan gün ve haftanın günleri grafikleri altta kalır.

## Hedef dışı ve kısıtlar
- Apple Sağlık / GPS bağlantısı, nabız, tur süreleri yok. Yeni paket yok.
- Eski kayıtlar, toplamlar, seriler ve hedefler değişmez. Koşunun birimi km değilse tempo gösterilmez.

## Yaklaşımlar
1. **Ağırlıktaki ortak grafik parçalarını kullanmak (seçilen).** Kıyas, rekor ve kıyas kartları ortaklaşır.
2. Koşu ve yürüyüşü ayrı ekranlar yapmak: aynı işi iki kez yazdırır.
3. Verileri Apple Sağlık'tan almak: izin ve derlenmiş uygulama ister; ayrı iş olarak önerildi.

## Plan
1. `templates.ts`: `walk` türü, `units`, birime göre ana alan (`isPrimary`), `parseTime`/`formatTime`; `records.ts`, `quickAdd.ts`
   ve form buna uyar. Testler: birime göre toplam, hızlı ekleme, 32:06 gidiş dönüşü, hatalı saniye, eski miktarın alana dolması.
2. `moves.ts`: `getMoves`, `getMoveTotals`, `getPace`, `getMoveRecords`, `compareLastMoves`, `getPaceTicks`. Testler: miktarla girilmiş
   eski gün, süresiz koşu temposu etkilemez, 5/10 km sınırları, km olmayan birim, ay sınırını aşan hafta.
3. `chartParts.tsx` ortak parçalar; `MoveCharts.tsx`; `LineChart` ters eksen. Web derlemesinde bakılır.
