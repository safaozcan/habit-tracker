# Mağaza sayfası

App Store ve Google Play'e yazılacak her şey burada: [Türkçe metinler](tr.md), [İngilizce metinler](en.md), [ekran görüntüleri](ekranlar).

## İki mağazada da aynı

| Alan | Değer |
|---|---|
| Uygulama kimliği | `com.safaozcan.habittracker` (yayından sonra değişmez) |
| Ana dil | Türkçe; İngilizce ikinci dil |
| Fiyat | Ücretsiz; uygulama içi satın alma ve reklam yok |
| Kategori | Üretkenlik |
| Gizlilik politikası (Türkçe) | `https://github.com/safaozcan/habit-tracker/blob/main/GIZLILIK.md` |
| Gizlilik politikası (İngilizce) | `https://github.com/safaozcan/habit-tracker/blob/main/PRIVACY.md` |
| Destek adresi | `https://github.com/safaozcan/habit-tracker/issues` |

Bu adresler, gizlilik politikası `main`'e birleşince ve depo herkese açık kaldığı sürece çalışır.

Apple destek sayfasında gerçek iletişim bilgisi ister. GitHub sayfası yeterli bulunmazsa politikaya ve destek adresine bir e-posta eklenmeli.

## App Store Connect

- **Uygulama gizliliği:** "Veri toplanmıyor" (Data Not Collected).
- **Cihazlar:** yalnızca iPhone; iPad görüntüsü gerekmez.
- **Yaş sınırı soruları:** hazır listede alkolü, sigarayı ve pornoyu bırakma alışkanlıkları var. Alkol, tütün ve yetişkin içeriği sorularını bunu bilerek yanıtla.
- **İnceleme notu:** "The app has no account and no server. All data is stored on the device. Reminders are local notifications."
- **Ekran görüntüleri:** 6,9 inç için 1290 × 2796, saydamsız PNG ya da JPEG, 1–10 tane. 6,9 inç verilince 6,5 inç gerekmez.

`ekranlar/app-store` klasöründekiler **taslaktır**: Android öykünücüsünden alındı, durum çubuğu kesildi. Apple'a göndermeden önce aynı beş ekran iPhone'da çekilip görseller yeniden üretilmeli.

## Google Play Console

- **Veri güvenliği:** veri toplanmıyor, paylaşılmıyor.
- **Reklam:** yok. **Uygulamaya erişim:** kısıtlama yok, giriş gerekmiyor.
- **Sağlık uygulaması beyanı** sorulursa: antrenman, uyku ve meditasyon kaydı var; tıbbi bir özellik yok.
- **Görseller:** `ekranlar/google-play` klasöründe 5'er ekran görüntüsü (1080 × 1920), tanıtım görseli (1024 × 500) ve simge (512 × 512) hazır.

## Görselleri yeniden üretme

Ham görüntüler `tr-1.png` … `en-5.png` adıyla bir klasöre konur. Sırası ve temaları: Bugün (Nane), ağırlık grafikleri (Gökkuşağı), aylık özet (Lavanta), renk paletleri (Makaron), koyu görünümde Bugün (Gece).

```bash
node docs/magaza/olustur.js <ham klasörü> google-play
node docs/magaza/olustur.js <ham klasörü> app-store 0.062 0.03
```

Son iki sayı, üstten ve alttan kesilecek orandır; iPhone'da durum çubuğu daha yüksektir.
