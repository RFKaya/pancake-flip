# Görevler ve Durum

Ders planı fazlara ayrılır; her görev kendi dalında ve PR ile yapılır. Bu bölüm bugünkü durumu ve açık işleri tutar; ayrıntılı plan `docs/gelistirme-plani.md` dosyasındadır.

## Tamamlananlar

Hafta 3 teslimi (Faz 0) kapandı ve `v0.1.0-batch-01` etiketi atıldı; Hafta 4 görevleri 10–16 birleşti ve `v0.2.0-batch-02` etiketi atıldı. Hafta 5'te dil kuralı, lat.md, yönetim panelinin ilk üç aşaması ve izinler geldi.

| Aşama | Durum |
|---|---|
| Faz 0 — Hafta 3 (8 görev) | tamam, etiketli (`v0.1.0-batch-01`) |
| 09.1 master koruması | tamam, kural seti etkin (PR #61, #69, #70) |
| 10–16 — Hafta 4 | tamam, etiketli (`v0.2.0-batch-02`, PR #62–#67, #74) |
| Oyun çekirdeği, sonsuz seviye, fişler, rehber, profil | uygulandı |
| Derleme uyarıları, lat.md | tamam (PR #72, #73) |
| AGENTS.md Çince/Japonca karakter yasağı | tamam (PR #75) |
| Yönetim paneli 1/4, 2/4, 3/4, 4/4 | tamam (PR #76, #77, #78, #84) |
| Yetkiler: bildirim izni ve `/izinler` | tamam (eğitmen PR #79, belge uyumu PR #80) |
| README ekran görüntüleri ve oynanış videosu | tamam (PR #83, #85) |
| Vize ekran görüntüsü otomasyonu | tamam (PR #86) |
| Otomatik yayın (Release) ve platform ayarları | tamam (eğitmen PR #87, #88); `v0.0.1-deneme` ve `v0.0.2-deneme` etiketleri atıldı |

## Açık işler

Bugün açık olan işler, bekleyen kararlar ve planlanan özellikler aşağıdadır.

- PR #89 (oyun içi öğretici) bir onaylı (RedRiveRR; gereken 1), RFKaya'nın birleştirmesini bekliyor; birleşince test sayısı ve oyun belgeleri değişir.
- Panelde yayınlanan ayarlar oyuna yansımaz: oyun JSON'dan okur, panel veritabanına yazar ([[mimari#Yerel arka uç]]).
- Gerçek Tauri uygulamasında panel ve `/izinler` elle denenmedi; PR'lar yalnız tarayıcıda ve sahte `invoke` ile doğrulandı.
- Teslim: `screenshots.zip` ve `proje.zip` hazırlanıp Blackboard'a öğrenci tarafından yüklenir ([[docs/teslim.md]]); yükleme repodan doğrulanamaz.
- Eğitmenin yayın görevi: Telegram botu kurulumu ve Proje Teslimleri konusuna sürüm bağlantısı öğrenci işidir ([[docs/yayin-ve-telegram.md]]); repodan doğrulanamaz.
- Planlanan: F1 ikinci tabak, F2 ileri müşteriler, F4 dekor, F5 oyun içi dört dil + RTL, F6 başarımlar, F7 Android derlemesi, F8 sonsuz servis.

## Çalışma akışı

Sıra değişmez: şartname → plan onayı → değişiklik → doğrulama → istem günlüğü. Dal adı `feature/…`, `fix/…` ya da `docs/…` olur; `master`'a doğrudan commit atılmaz ve bir dal bir PR'dır ([[AGENTS.md]], [[docs/gelistirme-plani.md]]).

PR'lar `master` korumasıyla girer: 1 onay gerekir ([[docs/kurallar.md]]). İş bitmeden `bun run check`, `bun test` ve `bun run build` yeşil olmalıdır. Her görevin kaydı `docs/istemler/NN-kisa-ad.md` dosyasına yazılır.
