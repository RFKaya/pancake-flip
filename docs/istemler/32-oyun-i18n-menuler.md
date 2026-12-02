# 32 — Oyun İçi 4 Dil (F5), 1/3: Altyapı ve Menüler

Dal: `feature/oyun-i18n` · Tarih: 02.12.2026 · Kaynak: kullanıcı isteği (planda açık duran F5)

## Araç ve model

Claude Code (masaüstü uygulaması), model Claude Sonnet 5.5.

## Şartname

- **Amaç:** Oyun ekranlarının dili seçilebilsin: Türkçe, English, العربية, فارسی. Dil Profil → Dil ayarıdır, cihazda saklanır; Arapça ve Farsça sağdan sola çizilir. Bu PR altyapıyı ve menü ekranlarını kapsar (F5'in 1/3'ü).
- **Kapsam dışı:** Oyun sahnesi ve oyun içi metinler (`Restoran`, `Tava`, Geliştirici paneli, Öğretici; 2/3), malzeme, müşteri tipi, mekanik ve kilometre taşı adları (`*.json`; 3/3), yönetim paneli (yalnız Türkçe kalır), yeni bağımlılık, Rust'taki izin metinleri.
- **Kararlar (onaylandı):** sahne her dilde soldan sağa kalır, yalnız yazılar sağdan sola çizilir; çeviri 3 PR'da tamamlanır (2. PR, #89 birleşince başlar).
- **Kabul ölçütleri:** Her dilde `/profil`, `/fislerim`, `/izinler` ve alt menü çevrili; dil seçimi anında uygulanır, sayfa geçişinde ve yeniden yüklemede korunur; bilgi sayfaları adresteki dilini korur; `<html lang dir>` doğru; sözlükte anahtar eksikse derleme hata verir; testler ve `astro build`/`astro check` temiz.
- **Dokunulacak dosyalar:** `src/lib/oyun-sozluk.ts`, `oyun-sozluk.test.ts`, `oyun-dili.svelte.ts` (yeni); `Layout.astro`, dört oyun sayfası, `AppNav`, `AppHeader`, `Profil`, `Fislerim`, `Izinler` (metinler ve dil seçici); `Restoran.svelte` (yalnız kök `dir="ltr"`); `docs/mimari-agac.md`, `docs/gelistirme-plani.md`, `lat.md/arayuz.md`, `lat.md/testler.md`; bu günlük.
- **Doğrulama adımları:** `astro check`, `astro build`, test sayımı; dört dilde ekran görüntüleri; tarayıcıda dil seçimi, sayfa geçişi, bilgi sayfası ve Türkçe'ye dönüş.

## İstem

Kullanıcı isteği (özet): F5'i (oyun içi 4 dil + RTL) yap. Sunulan plan ve iki karar (sahne yönü, kapsam) onaylandı.

## Plan (değişiklikten önce)

1. Sözlük: `Record<Dil, …>` desenindeki `i18n.ts` ve `admin-sozluk.ts` örnek alınır; `oyun-sozluk.ts` Türkçe kaynaktan tip türetir, diğer diller o tipe zorlanır.
2. Dil deposu: `tema.svelte.ts` deseninde (`oyun-dili.svelte.ts`), `localStorage` anahtarı `dil`; Türkçe'de kayıt tutulmaz.
3. `Layout.astro`: oyun sayfalarına `oyunDili` bayrağı; satır içi betik açılışta ve `astro:before-swap`'ta `<html lang dir>` yazar (bilgi sayfalarına dokunmaz).
4. Menü bileşenleri sözlükten okur; Profil'e dil seçici; RTL için fiziksel `left/right` yerine mantıksal özellikler.
5. Test, belgeler, doğrulama.

## Düzeltmeler

- Dil deposunun ilk değeri önce `<html data-oyun-dili>`'den okunuyordu; bilgi sayfalarında bu öznitelik olmadığı için menü Türkçe'ye dönerdi. Doğrudan `localStorage`'dan okunacak şekilde değiştirildi (menü her sayfada seçili dilde, sayfa içeriği adresteki dilde).
- Adisyon kodu biçimi `KRP-SSS-YXXXXXX` bir sözleşmedir; ilk çevirilerde yer tutucular (LLL/S) değiştirilmişti, kod biçimiyle çelişmesin diye aslına döndürüldü ve testle sabitlendi.
- Fişlerim'de döngü değişkeni `f`, yeni sözlük değişkeniyle çakışıyordu; döngü değişkeni `fis` oldu.
- `padding-right`/`border-right`/`right` kullanan üç yer mantıksal özelliklere çevrildi (`Profil` karne çizgileri, `Fislerim` "YENİ" damgası).
- **İnceleme düzeltmesi (RFKaya, erişilebilirlik):** Dil seçici düğme + `role="radio"` iken ok tuşlarıyla seçim yapmıyor ve dört Tab durağı oluşturuyordu. Aynı adlı yerel radyo girdilerine çevrildi (tarayıcı ok tuşunu ve tek Tab durağını kendisi yönetir, odak halkası `:has(input:focus-visible)` ile). Çevrilen menü ve başlığa seçili dil `lang` olarak eklendi; böylece Türkçe `/hakkinda` sayfasındaki İngilizce menü ekran okuyucuya İngilizce işaretlenir.
## Doğrulama

```text
astro check                         → 0 errors, 0 warnings, 0 hints
astro build                         → 58 page(s) built, Complete
test( sayısı                        → 135 (129 + 6 yeni; lat.md/testler.md ile aynı)
ekran görüntüleri                   → profil, fislerim, izinler × tr/en/ar/fa gözle kontrol edildi
tarayıcı etkileşimi (CDP)           → English seç: lang=en, menü İngilizce; Fişlerim'e geçişte korundu;
                                      العربية: lang=ar dir=rtl; /hakkinda: lang=tr (adres dili), menü Arapça;
                                      Türkçe'ye dönüş: kayıt silindi
yerel lat.md denetimi               → geçti
klavye (CDP)                        → ArrowRight/ArrowLeft seçimi değiştirir (RTL'de yön doğru), Tab gruptan tek adımda çıkar;
                                      /hakkinda: html lang=tr, menü ve başlık lang=fa (seçili dil)
```

Yapılamayanlar: `bun test` (bu makinede yok; yeni testler çalıştırılmadı, yalnız tür denetimi ve sayım yapıldı), gerçek `lat check`, Tauri uygulamasında deneme.

## Sınırlar

- **Arapça ve Farsça çeviriler anadili konuşan biri tarafından okunmalıdır**; ben yazdım ve kendi kontrolümle sınırlı.
- Kalan Türkçe: oyun sahnesi, Geliştirici paneli, "Sıradaki yenilik" ve fiş şeridindeki veri adları (2/3 ve 3/3), Rust'tan gelen bilinmeyen izin başlıkları, sayfa sekme başlıkları (`<title>`).
- Oyun sahnesi seçilen dilden bağımsız soldan sağa kalır (`Restoran.svelte` kökünde `dir="ltr"`); sahne metinleri 2. PR'da çevrilir.

## Birleştirme doğrulaması

- Kullanıcının onayıyla güncel `master` bu dala alındı. `Restoran.svelte` içinde sahnenin `dir="ltr"` özelliği ve öğreticinin ağır çekim düzeni korundu. İstem günlüğünde 30, 31 ve 32 numaralı kayıtlar birlikte tutuldu.
- `Profil.svelte` içindeki görünür odak halkası, iOS 15.0–15.3 desteği için `:focus-within` ile uygulanıyor.
- Birleşik ağaçta `bun test` 146 test geçirdi, `bun run build` 58 sayfa derledi ve `bun run check` temiz tamamlandı.
- Chrome'da 390×844 boyutta ok tuşları, tek Tab durağı, görünür odak, seçili dilin korunması, Türkçe bilgi sayfasındaki İngilizce menü, Arapça ve Farsça RTL yönü ve LTR oyun sahnesindeki öğretici başlangıcı doğrulandı. Gerçek iOS cihazında deneme yapılmadı.
