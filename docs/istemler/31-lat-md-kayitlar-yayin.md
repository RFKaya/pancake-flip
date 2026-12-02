# 31 — lat.md Güncellemesi: Panel 4/4, Yayın ve Platform Ayarları

Dal: `docs/lat-md-kayitlar-yayin` · Tarih: 02.12.2026 · Kaynak: kullanıcı isteği

## Araç ve model

Claude Code (masaüstü uygulaması), model Claude Sonnet 5.5.

## Şartname

- **Amaç:** `lat.md/` grafiğini #83–#88 sonrası güncel master'a getirmek: yönetim paneli 4/4 ekranları, otomatik yayın (Release) ve minimum OS sürümleri, vize ekran görüntüsü otomasyonu, güncel test sayısı ve görev durumu.
- **Kapsam dışı:** #89 (oyun içi öğretici; birleşmedi, birleşince ayrıca güncellenir), oyun ve panel kodunun davranışı, `docs/` belgelerinin yerini almak, yeni bağımlılık.
- **Kabul ölçütleri:** `lat.md` kuralları sağlanır (bağlantılar çözülür, her bölümün girişi ≤250 karakter, her test şartnamesi kodda `@lat:` ile anılır); anlatılanlar master'daki kodla ve `docs/` ile çelişmez; `astro build` ve `astro check` temiz.
- **Dokunulan dosyalar:** `lat.md/arayuz.md`, `mimari.md`, `platform.md`, `testler.md`, `gorevler.md`, `lat.md/lat.md`; `src/lib/yonetim.test.ts` ve `src/lib/yukleyici.test.ts` (yalnız birer `@lat:` yorumu); bu günlük; `docs/istemler/README.md`.
- **Doğrulama adımları:** yerel `lat.md` denetimi, test sayımı, `astro build`, `astro check`.

## İstem

Kullanıcı isteği (özet): açık PR'ları kontrol et ve yapılabilecek işi yap; lat.md güncellemesi için sunulan plan onaylı sayıldı.


## Plan (değişiklikten önce)

1. Güncel `master`'dan dal aç; neyin eskidiğini `lat.md` ile kod ve `docs/` arasında karşılaştırarak bul.
2. `arayuz`: panelin dört yeni ekranı; "henüz yoktur" cümlesi kalkar. `testler`: 129 test ve yeni "Yönetim kayıt ekranları" şartnamesi. `mimari`: "Yayın ve derleme". `platform`: "Minimum sürümler". `gorevler`: tamamlananlar ve açık işler.
3. Yeni şartnameyi iki test dosyasına `@lat:` ile bağla.
4. Doğrula, günlüğü yaz, tek `docs:` PR'ı aç.

## Düzeltmeler

- `gorevler.md`'nin bir kısmı başkasının PR'larında (#84–#86) zaten güncellenmişti; çift anlatım olmaması için eskiyen satırlar (#84 "henüz birleşmedi", teslim dalı notu, video satırı) kaldırılıp tabloya taşındı.
- `platform.md`'deki "Tek istisna `kayitListesi`" cümlesi #84'ten sonra yanlıştı: oyuncu, fiş, şüpheli kayıt ve denetim kaynakları web'de `YalnizUygulamada` döner. Cümle buna göre düzeltildi.
- Eğitmenin yayın görevi (Telegram botu, Proje Teslimleri) ve Blackboard yüklemesi repodan doğrulanamaz; "açık iş" olarak ve bu belirtmeyle yazıldı, tamamlandı denmedi.
- **İnceleme düzeltmesi (RFKaya):** `gorevler.md` #89 için "iki onaylı" yazıyordu; GitHub'da tek onay var (yazar kendi PR'ını onaylayamaz, gereken 1). Düzeltildi. `mimari.md` tüm Release paketlerini "imzasız" diyordu; Android APK debug anahtarıyla imzalanıyor, masaüstü paketleri ve iOS IPA imzasız. Ayrım eklendi. Test sayısı (129) #89 birleşince birleşik `bun test` çıktısıyla güncellenecek; bu makinede `bun` yok.
- `lat` komutu bu makinede yok; yerel denetim betiği (repoya girmez) yeniden yazıldı.

## Doğrulama

```text
yerel lat.md denetimi           → bağlantılar, giriş paragrafları, @lat bağları geçti
test( sayısı (9 dosya)          → 129 (testler.md ile aynı)
astro build                     → 58 page(s) built, Complete
astro check                     → 0 errors, 0 warnings, 0 hints
```

Yapılamayanlar: gerçek `lat check`, `bun test` ve `bun run check` (bu makinede `lat` ve `bun` yok). Kod davranışı değişmedi.

## Birleştirme öncesi doğrulama

Codex, GPT-6. #89 `master` dalına girdikten sonra güncel `master` ile #90 ayrı bir çalışma dizininde birleştirildi. İstem günlüğündeki çakışma 30 ve 31 numaralı kayıtlar korunarak çözüldü. Oyun içi öğretici tamamlananlara taşındı ve `lat.md/testler.md` birleşik test sonucuyla güncellendi.

- `bun test` ile 11 dosyada 140 test geçti.
- `bun run build` 58 statik sayfayı derledi.
