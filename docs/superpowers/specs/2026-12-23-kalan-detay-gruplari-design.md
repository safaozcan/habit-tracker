# Ders, uyku, meditasyon ve birikim detayları: kısa tasarım ve plan

**Amaç:** Detaylı alışkanlıklar işinin kalan dört grubu. Girilen her detayın grafikte bir karşılığı olsun.
Safa dört grubun da ayrı PR'larla yapılmasını istedi (23 Aralık 2026). Alanlar ve grafikler Claude'un önerisidir;
her PR'daki ekran görüntüsünden incelenir.

## Ortak kurallar
- Yalnızca süre ya da miktar girmek yeter; diğer alanlar isteğe bağlıdır.
- Kayıtlı alışkanlıklar kendiliğinden dönüştürülmez; Düzenle ekranında "Detay türü" ile seçilir, eski miktarlar korunur.
- Puanlar 1-5 arasıdır ve beş yüzle verilir. Yeni paket yok.
- Grafiklerde önceki dönemin aynı günleriyle kıyas, gelişim çizgisi, dönem çubukları ve rekorlar bulunur; yapılan gün,
  seri ve haftanın günleri altta kalır.

## Gruplar
1. **Ders ve alıştırma** (ders, konuşma pratiği, enstrüman, Duolingo): süre, konu, çalışma türü, verim puanı.
   Konulara ve türe göre süre, konulara göre verim, konuların son çalışıldığı gün, en yoğun hafta ve ay.
2. **Uyku** (8 saat uyu): yatış ve kalkış saati, kalite puanı. Süre saatlerden hesaplanır; istenirse elle yazılır.
   Kayıt uyanılan güne yazılır. Uyku düzeni (gece başına yatış-kalkış çubuğu), ortalama saatler, yatış saatinin
   ne kadar oynadığı, haftanın günlerine göre süre, uyku süresine göre kalite.
3. **Meditasyon**: süre, tür, öncesi ve sonrası ruh hâli puanı. Türlere göre süre ve ruh hâlindeki değişim.
4. **Birikim** (para biriktir): miktar, kaynak ve alışkanlığa bağlı isteğe bağlı toplam hedef. Hedefin doluluğu,
   biriken toplamın çizgisi, son 90 günün hızıyla tahmini bitiş, kaynaklara göre dağılım.

## Hedef dışı
Apple Sağlık bağlantısı, zamanlayıcı, aynı güne birden çok kayıt, birikimden para çekme, birden çok birikim hedefi.

## Yaklaşımlar
1. **Var olan detay şablonuna yeni alan türleri eklemek (seçilen):** giriş ekranı, özet ve kayıt biçimi ortak kalır.
2. Her gruba ayrı ekran: aynı işi dört kez yazdırır.
3. Yalnızca var olan sayı ve metin alanları: saat, puan ve hedef gösterilemez.

## Plan
Sırayla, her PR öncekinin dalı üzerine kurulur: ders (puan alanı, `sessions.ts`, `SessionCharts`), uyku (saat alanı,
`sleep.ts`, `RangeChart`), meditasyon (`SessionCharts` ortak kullanılır), birikim (`savingsGoal`, `savings.ts`).
Her birinde hesaplar birim testiyle, ekranlar web derlemesinde denetlenir.
