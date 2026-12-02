# 33 — Oyun İçi 4 Dil (F5), 2/3: Veri Adları

Dal: `feature/oyun-i18n-veri-adlari` (#92 üzerine) · Tarih: 02.12.2026 · Kaynak: kullanıcı isteği (F5'in devamı)

## Araç ve model

Claude Code (masaüstü uygulaması), model Claude Sonnet 5.5.

## Şartname

- **Amaç:** Oyun verisindeki adlar (müşteri tipi, mekanik, kilometre taşı başlığı ve alt yazısı, açılış adları) seçili dilde görünsün; JSON'daki Türkçe adlar bozulmasın.
- **Kapsam dışı:** Oyun sahnesi metinleri ve Restoran'daki kilometre/açılış bildirimi (3/3, #89 birleşince), JSON dosyalarının değiştirilmesi, yönetim paneli (Türkçe kalır), yeni bağımlılık.
- **Kabul ölçütleri:** Profil'deki "Sıradaki yenilik" ve Fişlerim'deki kilometre şeridi seçili dilde; bugünkü her kimlik dört dilde çevrili (test); çeviri eksikse Türkçe metne düşer, çökmez; `astro check` ve `astro build` temiz.
- **Dokunulacak dosyalar:** `src/lib/oyun-adlari.ts`, `oyun-adlari.test.ts` (yeni); `Profil.svelte`, `Fislerim.svelte`; `lat.md/arayuz.md`, `lat.md/testler.md`, `docs/gelistirme-plani.md`, `docs/mimari-agac.md`; bu günlük.
- **Doğrulama adımları:** `astro check`, `astro build`, test sayımı, yerel `lat.md` denetimi, dört dilde ekran görüntüsü.

## İstem

Kullanıcı isteği (özet): F5'e devam et; açıkta kalan işi tamamla.

## Plan (değişiklikten önce)

1. Adlar JSON'da değiştirilmez; kimliğe göre çeviri tabloları `oyun-adlari.ts`'te tutulur (malzeme adları zaten `i18n.ts`'te var, ortak kullanılır).
2. `acilisAdi` ve `kilometreMetni` yardımcıları: çeviri yoksa JSON'daki metin.
3. Test: bugünkü her kimlik her dilde çevrili; Türkçe çeviri JSON ile aynı (veri değişirse test uyarır).
4. Sıra değişikliği: planda 2/3 oyun ekranıydı, ama o #89'u beklediği için bu bağımsız iş öne alındı; oyun ekranı 3/3 oldu.

## Doğrulama

Sonuçlar PR açıklamasında ve aşağıdadır.

```text
astro check                         → 0 errors, 0 warnings, 0 hints
astro build                         → 58 page(s) built, Complete
test( sayısı                        → 139 (135 + 4 yeni; lat.md/testler.md ile aynı)
yerel lat.md denetimi               → geçti
tarayıcı (CDP), Profil .siradaki ve Fişlerim .serit:
  tr  Sıradaki yenilik: 🍫 Çikolata · seviye 5     | VIP MÜŞTERİLER! …
  en  Coming next: 🍫 Chocolate · level 5          | VIP CUSTOMERS! …
  ar  الجديد القادم: 🍫 شوكولاتة · المستوى 5        | زبائن كبار الشخصيات! …
  fa  تازه بعدی: 🍫 شکلات · سطح 5                   | مشتری‌های وی‌آی‌پی! …
```

Yapılamayanlar: `bun test` (bu makinede yok; yeni testler çalıştırılmadı, tür denetimi ve sayım yapıldı), gerçek `lat check`, Tauri'de deneme. Arapça ve Farsça çeviriler anadili konuşan biri tarafından okunmalıdır.

## Birleştirme doğrulaması

- Kullanıcının onayıyla PR hedefi `master` olarak değiştirildi. #92 birleşince güncel `master` bu dala alındı. Yönetim kayıtları, oyun sözlüğü ve veri adı şartnameleri birlikte korundu.
- Birleşik ağaçta `bun test` 150 test geçirdi, `bun run build` 58 sayfa derledi ve `bun run check` temiz tamamlandı.
- Chrome'da 390×844 boyutta Arapça ve Farsça RTL, Fişlerim'de örnek Farsça kilometre taşı başlığı, soldan sağa kalan oyun sahnesi ve öğretici başlangıcı doğrulandı. Gerçek cihazda deneme yapılmadı.
