# Geliştirme Planı ve Görev Listesi — Pancake Flip!

> Bu belge **ne zaman, hangi sırayla, hangi dalda** ne yapılacağını tanımlar. Oyun kuralları [`oyun-tasarimi.md`](oyun-tasarimi.md)'de, kod yapısı [`oyun-mimarisi.md`](oyun-mimarisi.md)'de, hocanın haftalık görevleri [`tasks/week-3/`](tasks/week-3/) altında. Hocanın görev dosyasıyla bu plan çelişirse **hocanınki geçerlidir**.
>
> Yapay zeka ajanına (Claude Sonnet) verilecek talimat: [`sonnet-talimati.md`](sonnet-talimati.md)
>
> Birden fazla kişi/ajan çalışıyorsa: [`ortak-gelistirme.md`](ortak-gelistirme.md)

---

## 0. Her görevin iş akışı (değişmez)

1. `master` güncel → görevin **kendi dalı** açılır (aşağıdaki tabloda yazılı). Bir dal = bir görev = bir PR.
2. Geliştirme küçük adımlarla yapılır. Her adımdan sonra `bun run build` (0 hata), mantık değiştiyse `bun test`.
3. Commit mesajları `feat:` / `fix:` / `docs:` ile başlar.
4. `git push -u origin <dal>` → GitHub'da PR açılır. PR açıklaması: ne yapıldı (2–3 cümle) + yapay zekaya verilen görev + test sonucu.
5. **Ajan** PR'ı açar, build/test yeşilse kendisi **merge eder** (öğrencinin açık talimatı, 2026-10-07). Öğrenci istediği zaman "Files changed" sekmesinden inceleyebilir.
6. Bu belgedeki ilgili kutu aynı PR'da işaretlenir (`[x]`).

Etiketler: Hafta 3 sonu `v0.1.0-batch-01` (Görev 09), MVP sonu `v0.2.0-mvp`, tam sürüm `v1.0.0`.

---

## Faz 0 — Hafta 3 teslimi (son tarih: 9 Ekim 2026 23:59)

> Bu fazda **oyun kodu yazılmaz.** Hafta 3 notu tamamen bu görevlerden gelir. Oyuna başlamak teslimi riske atar.

| Durum | Görev | Dal | Hocanın dosyası |
|---|---|---|---|
| [x] | 02 Proje fikri + oyun planı | `feature/proje-fikri` | [02](tasks/week-3/02-proje-fikriniz.task.md) |
| [x] | 04 AGENTS.md, CLAUDE.md, GEMINI.md | `feature/agents-md` | [04](tasks/week-3/04-agents.task.md) |
| [x] | 05 Markalama, renk, ikon | `feature/branding` | [05](tasks/week-3/05-branding.task.md) |
| [x] | 07 Mimari ağaç, responsive | `feature/mimari-agac` | [07](tasks/week-3/07-hedefler-agac-yapisi.task.md) |
| [x] | 06 Bilgi sayfaları (4 dil) | `feature/bilgi-sayfalari` | [06](tasks/week-3/06-info-pages.task.md) |
| [x] | 03 README | `feature/readme` | [03](tasks/week-3/03-readme.task.md) |
| [x] | 08 İleri AGENTS.md | `feature/agents-pro` | [08](tasks/week-3/08-agents-pro.task.md) |
| [x] | 09 Denetim + `v0.1.0-batch-01` etiketi | `fix/batch-01-final-compliance` | [09](tasks/week-3/09-progress-batch-01.task.md) |

Görev 01 ve 01.2 öğrencinin işidir (fork, collaborator daveti, form, ZIP); 01.2'nin PR şartı yukarıdaki PR'larla karşılanır.

Batch 01 teslim kaydı: [`teslim.md`](teslim.md). Eğitmen ön değerlendirmesi: [`k1/01.review.md`](k1/01.review.md).

---

## Faz 0.5 — Hafta 4 (Batch 02, ön yayın)

Görevler: [`tasks/week-4/`](tasks/week-4/README.md). Her görev şartname → plan → değişiklik → doğrulama döngüsüyle yapılır ([`AGENTS.md`](../AGENTS.md) §4); her birinin istem günlüğü [`istemler/`](istemler/README.md) altındadır. Son tarih ve Görev 16 (Batch 02 denetimi) 14.10.2026 dersinde duyurulacak.

| Durum | Görev | Dal / PR | Günlük |
|---|---|---|---|
| [x] | 09.1 Master koruması (ön koşul) | `feature/09-1-master-korumasi` (#61, belge) · `feature/09-1-master-korumasi-kanit` (#69, ayarlar ve kanıt) | [kanıt](kanit/master-korumasi.png) |
| [x] | 10 Çalışma yöntemi | `feature/10-calisma-yontemi` (#62) | [10](istemler/10-calisma-yontemi.md) |
| [x] | 11 Veri sözleşmesi | `feature/11-veri-sozlesmesi` (#63) | [11](istemler/11-veri-sozlesmesi.md) |
| [x] | 12 Kart bileşeni | `feature/12-kart-bileseni` (#64) | [12](istemler/12-kart-bileseni.md) |
| [x] | 13 Liste ekranı ve üç durum | `feature/13-liste-ve-uc-durum` (#65) | [13](istemler/13-liste-ve-uc-durum.md) |
| [x] | 14 Detay ekranı ve gezinme | `feature/14-detay-ekrani` (#66) | [14](istemler/14-detay-ekrani.md) |
| [x] | 15 Rust komutu: tipli sonuç ve hata | `feature/15-rust-komutu` (#67) | [15](istemler/15-rust-komutu.md) |
| [x] | 16 Batch 02 denetimi + `v0.2.0-batch-02` etiketi | `feature/16-batch-02-denetimi` | [16](istemler/16-batch-02-denetimi.md) |

Batch 02 ilerleme kaydı: [`ilerleme-batch-02.md`](ilerleme-batch-02.md).

### Hafta 5 (son tarih: 27.10.2026 23:59)

Eğitmenin Hafta 05 raporundaki işler. Yönetim paneli `RFKaya/Pancake-flip-2` reposundan `/admin` altına dört aşamada taşınır; Tailwind ve lucide-react yerine projenin CSS değişkenleri ve emoji, veri yerel arka uçtan ([`backend.md`](backend.md)).

| Durum | İş | Dal / PR | Günlük |
|---|---|---|---|
| [x] | lat.md bilgi grafiği | `docs/lat-md` (#73) | [17](istemler/17-lat-md.md), [18](istemler/18-lat-md-bilgi-grafi.md) |
| [x] | AGENTS.md: Çince/Japonca karakter yasağı | `feature/ajan-dil-kurali` (#75) | [19](istemler/19-ajan-dil-kurali.md) |
| [x] | Yönetim paneli 1/4: iskelet, sözlük, `native.ts`, giriş, Panel Özeti | `feature/admin-panel-iskelet` | [20](istemler/20-admin-panel-iskelet.md) |
| [x] | Yönetim paneli 2/4: Malzemeler, Müşteri Tipleri | `feature/admin-panel-katalog` | [21](istemler/21-admin-panel-katalog.md) |
| [x] | Yönetim paneli 3/4: Seviye Eğrisi, Denge, Kilometre Taşları, Sürümler, Simülatör | `feature/admin-panel-ayarlar` | [22](istemler/22-admin-panel-ayarlar.md) |
| [x] | Yetkiler (izinler): bildirim izni ve `/izinler` ekranı (eğitmenin başlangıç PR'ı); belge ve platform tablosu uyumu | `feature/yetkiler-izin-altyapisi` (#79), `feature/izin-belge-uyumu` | [23](istemler/23-izinler.md) |
| [x] | Yönetim paneli 4/4: Oyuncular, Fişler, Şüpheli Kayıtlar, Denetim Günlüğü | `feature/admin-panel-kayitlar` | [26](istemler/26-admin-panel-kayitlar.md) |
| [x] | README'ye ekran görüntüleri (`docs/gorseller/`) | `feature/readme-gorsel-video` | [25](istemler/25-readme-gorsel-video.md) |
| [x] | README'ye oynanış videosu (öğrencinin gerçek ekran kaydı) | `feature/27-readme-oynanis-videosu` | [27](istemler/27-readme-oynanis-videosu.md) |
| [x] | Vize için otomatik üç boyutta ekran görüntüleri ve teslim ZIP'leri | `feature/28-ekran-goruntusu-teslim` | [28](istemler/28-ekran-goruntusu-teslim.md) |

**09.1 tamamlandı:** depo sahibi `RFKaya` GitHub'da "master koruması" kural setini etkinleştirdi (varsayılan dal; silme ve force-push yasak; 1 onaylı PR zorunlu; bypass yok), merge commit ve otomatik dal silmeyi açtı, dış katkıcılar için iş akışı onayını zorunlu yaptı; `master`'a doğrudan push GH013 ile reddedildi. Kanıt: [`kanit/master-korumasi.png`](kanit/master-korumasi.png) (#69, RedRiveRR onayıyla birleşti). Belge kısmı: "PR güvenliği" ([`kurallar.md`](kurallar.md)).

### Faz 0 için projeye özgü kararlar
Puan kriterleri hocanın dosyalarında; burada yalnızca **bizim projeye ait** kararlar var.

**04 / 08 AGENTS.md**
- Proje adı: "Pancake Flip!". Hocanın şablonu kullanılır.
- Doküman tablosuna bütün `docs/*.md` dosyaları girer: `proje-fikri`, `oyun-tasarimi`, `oyun-mimarisi`, `gelistirme-plani`, `sonnet-talimati`, `klasor-mimarisi`, `branding`, `mimari-agac`, `kurulum`, `kurallar`, `teslim`, `kaynaklar` ve `tasks/`.
- Ek kurallar: "Oyun değerleri JSON'da, kodda sabit sayı yok", "`docs/tasks/` hocanındır, düzenlenmez", "yeni bağımlılık için öğrenciye sor".

**05 Markalama**
- Ton: sıcak, iştah açıcı, sevimli. Krem zemin, karamel ana renk, çilek vurgu, nane (başarı).
- Başlangıç önerisi (kontrast ≥ 4,5:1 olduğu **ölçülerek** doğrulanmalı, gerekirse koyulaştırılmalı):

| Token | Gündüz | Gece |
|---|---|---|
| `--zemin` | `#FFF8EC` | `#1E1510` |
| `--kart` | `#FFFFFF` | `#2A1F18` |
| `--metin` | `#3B2416` | `#FDF3E3` |
| `--renk-ana` (karamel) | `#B45309` | `#F59E0B` |
| `--vurgu` (çilek) | `#BE123C` | `#FB7185` |
| `--basari` (nane) | `#0F766E` | `#2DD4BF` |

- `AppHeader` logosu: "pancake<span>flip</span>". Pencere başlığı "Pancake Flip!", `productName` "pancake-flip", pencere 420×820 dikey kalır. Identifier: `edu.istinye.pancakeflip`.
- İkon: üst üste 3 krep + damlayan sos, düz renkli, 1024×1024 PNG. Önce SVG çizilir, PNG'ye çevrilir (yeni bağımlılık eklemeden: `bunx` ile geçici bir araç ya da tarayıcıda canvas ile dışa aktarma). Sonra `bun run tauri icon` ile bütün platform ikonları üretilir (Android ve iOS klasörleri dahil).
- Passo kırmızısı `#e4002b` ve "PassoKlon" yazıları bu görevde kaldırılır.

**07 Mimari ağaç**: sayfa ağacı şu rotalarla yazılır (servis ekranı dahil):
```
/                Bölümler (liste, filtre)
/bolum/[id]      Bölüm detayı (seçim, "Servise başla")
/servis/[id]     Servis (oyun) + Sonuç & adisyon kodu (Rust)
/fislerim        Fişlerim (Rust kodları geçmişi)
/mutfak          Yükseltmeler, malzeme rehberi, dekor
/profil          İstatistik, ayarlar, bilgi sayfalarına linkler
/hakkinda /iletisim /kosullar /gizlilik   (4 dil)
```
`klasor-mimarisi.md`'ye `src/lib/veri/` ve `src/lib/oyun/` birer satırla eklenir.

**06 Bilgi sayfaları**
- Dil yapısı önerisi: Astro'nun yerleşik `i18n` yönlendirmesi (`tr` varsayılan, `en`, `ar`, `fa`). `/en/hakkinda` gibi rotalar; `Layout.astro` dili ve `dir="rtl"` değerini rotadan alır. Yeni bağımlılık gerekmez.
- Hakkında: oyunun kısa anlatımı + etkileşimli bileşen (ör. tıklayınca dönen krep / mini "kendi kuleni yap" önizlemesi).
- Gizlilik: verilerin yalnızca cihazda `localStorage`'da tutulduğu ([oyun-tasarimi.md §14](oyun-tasarimi.md#14-kayıt-save)), KVKK.
- Profil sayfasından dört sayfaya link.

**03 README**: Başlık "Pancake Flip!", kısa tanıtım, en az 3 çalışan badge, kurulum, lisans, öğrenci adı ve numarası. Klasör ağacı kopyalanmaz, link verilir.

**09 Denetim**: Hocanın 9 maddelik matrisi doldurulur. Etiket `master` üzerinde, bütün PR'lar merge edildikten sonra atılır. Ekran görüntülerini öğrenci alır.

---

## Faz 1 — MVP (vize hedefi: "Bölüm 1–20 oynanır")

Her görevin sonunda oyun **çalışır durumda** olmalı. Bir görev bitmeden sonrakine geçilmez.

### G1 · Veri ve saf mantık — `feature/oyun-veri`
- **Amaç:** Arayüz olmadan bütün kuralların test edilebilir hâli.
- **Yapılacaklar:** `src/types/oyun.ts`; `src/lib/veri/` JSON'ları (malzemeler, müşteriler, yükseltmeler, 50 bölümün tamamı); `rng.ts`, `siparis.ts`, `pisirme.ts`, `degerlendirme.ts`, `ekonomi.ts`, `musteri.ts`, `kuyruk.ts` ve testleri; `package.json`'a `"test": "bun test"`.
- **Bitti sayılır:** `bun test` yeşil, `bun run build` 0 hata, hiçbir ekran değişmedi.
- **Test:** 1.000 farklı tohumla üretilen siparişlerin hepsi gramere uyuyor ve D aralığında (ya da en yakın); [§9.2](oyun-tasarimi.md#92-bir-siparişin-geliri) örneği net +29 veriyor; değerlendirmede eksik / fazla / yanlış / sıra / pişme vakaları ayrı ayrı doğru sonucu veriyor.

### G2 · Bölüm ekranları — `feature/bolum-ekranlari`
- **Amaç:** Şablonun liste ve detay ekranlarını oyuna çevirmek.
- **Yapılacaklar:** `/` → Bölümler (ızgara, yıldız, kilit, filtre); `/bolum/[id]` → detay (hedefler, yeni mekanik, menü, müşteri tipleri, "Servise başla" → `/servis/[id]` yer tutucu); alt menü sekmeleri; kilit ve yıldız için geçici kayıt okuması. Yerine geçen Passo dosyaları (Kesfet, EtkinlikDetay, `etkinlik/[id]`, `data.ts`) silinir.
- **Bitti sayılır:** Liste ve detay 375–430 px'de düzgün; Bölüm 1 açık, diğerleri kilitli; build 0 hata.
- **Test:** Filtreler; 50 detay sayfasının statik üretimi; gece teması; geri tuşu.

### G3 · Servis çekirdeği — `feature/servis-cekirdek`
- **Amaç:** Bölüm 1–3 baştan sona oynanabilsin.
- **Yapılacaklar:** `/servis/[id]` (`tamEkran`, `client:only`); `motor.ts`, `servis.svelte.ts`, `jest.ts`; Tava (halka, renk, yukarı kaydırma), Tabak (kule görseli, çöp), Malzeme rafı, tek müşteri slotu, sipariş kartı (✓ / kırmızı), "Ver"; değerlendirme sonucu yazısı (PERFECT / GREAT / GOOD / OLMADI + 2 satır neden).
- **Bitti sayılır:** Bölüm 1–3 tarayıcıda mobil görünümde ve `tauri dev`'de oynanıyor; doğru tabak PERFECT, eksik tabak GOOD/OLMADI veriyor.
- **Test:** Erken çevirme (çiğ), geç çevirme (fazla), yanık (otomatik çöp), çöp kutusu (basılı tutma), 60 fps hissi (DevTools Performance).

### G4 · Müşteri sistemi — `feature/musteri-sistemi`
- **Amaç:** Zaman baskısı ve önceliklendirme.
- **Yapılacaklar:** Kuyruk ve gelme aralığı; 3 slot; sabır halkası ve 5 yüz; Bölüm 10'dan sonra gitme; tipler: Normal, Çocuk, Aceleci, Cömert, Eleştirmen; 👀 kaçma riski; A/O/İ pişme dereceleri (Bölüm 8+); ikinci tava (Bölüm 12+).
- **Bitti sayılır:** Bölüm 1–20 sonuna kadar oynanabiliyor (henüz para yok).
- **Test:** Bölüm 9'da müşteri gitmiyor, 10'da gidiyor; Çocuk siparişleri D ≤ 4; 👀 müşteri geç servis edilince kaçıyor; iki tava aynı anda çalışıyor.

### G5 · Servis sonucu ve Rust adisyonu — `feature/servis-sonucu`
- **Amaç:** Şablonun "kod üretme" ekranı; ekonomi.
- **Yapılacaklar:** Ödeme, bahşiş, combo, maliyet (uçan "−2"); üst çubukta coin ve combo; servis sonu → `SonucPenceresi` (yıldızlar, döküm); Rust `fis_olustur` + `fisler.svelte.ts`; `/fislerim` (Biletlerim yerine; Passo dosyaları silinir).
- **Bitti sayılır:** `tauri dev`'de servis bitince `KRP-007-3A9F1C2` biçiminde kod çıkıyor ve Fişlerim'de görünüyor; tarayıcıda `WEB-` yedeği çalışıyor.
- **Test:** Yıldız eşikleri; combo artışı / sıfırlanması; `cargo test` formatı.

### G6 · Kayıt ve ilerleme — `feature/kayit-ilerleme`
- **Amaç:** Kalıcı ilerleme ve harcama.
- **Yapılacaklar:** `kayit.svelte.ts` (sürümlü); kilit açma (≥ 1 yıldız); `/mutfak` (Tava ve Sos şişesi yükseltmeleri, malzeme rehberi); Profil (istatistik, ses / titreşim / ipucu / dokunarak çevir ayarları, kaydı sıfırla). `sepet.svelte.ts` ve `/sepet` silinir.
- **Bitti sayılır:** Uygulama kapatılıp açılınca her şey yerinde; yükseltme pişirmeyi gerçekten hızlandırıyor.
- **Test:** Bozuk / eski kayıtla açılış (çökmemeli); coin yetmezken satın alma engelli.

### G7 · Öğretici ve his — `feature/ogretici-geribildirim`
- **Amaç:** "30 saniyede öğren" ve PERFECT tatmini.
- [x] **Öğretici** [İlk krep ve açılış yönergeleri](oyun-tasarimi.md#133-öğretici). Oyuncu yönergeleri izleyerek ilk siparişini tamamlayabilir. Yanlış hareket, aynı seviyede birden fazla açılış ve kayıt sonrası tekrar açılış doğrulandı.
- **His ve duraklatma:** PERFECT animasyonu, konfeti, uçan coin, Web Audio sesleri, titreşim, otomatik duraklatma ve devam / yeniden dene / çık menüsü.
- **Test:** Uygulama arka plana alınınca oyun durur. Sessiz ayarında ses gelmez.

### G8 · MVP dengesi — `feature/mvp-denge`
- **Amaç:** 1–20 eğlenceli ve adil.
- **Yapılacaklar:** Öğrenci 1–20'yi oynar, notlarını verir; değerler **yalnızca JSON'da** ayarlanır; hatalar düzeltilir. Görülen yeni bilgiler ilgili `docs/*.md` dosyasına yazılır.
- **Bitti sayılır:** Her bölüm en az bir kez ⭐⭐ ile geçildi; çökme yok. `master`'a `v0.2.0-mvp` etiketi.

---

## Faz 2 — Tam sürüm (final hedefi)

Sıra [oyun-tasarimi.md §15.2](oyun-tasarimi.md#152-tam-sürüm-final-hedefi-önem-sırasıyla)'deki önem sırasıdır.

| Durum | Görev | Dal |
|---|---|---|
| [ ] | F1 İkinci tabak + iki tabaklı sipariş | `feature/ikinci-tabak` |
| [ ] | F2 Kararsız, VIP, Şüpheli müşteriler | `feature/ileri-musteriler` |
| [x] | ~~F3 Bölüm 21–50~~ → **Sonsuz seviye sistemi** (bölümlerin yerini aldı; bkz. [`sonsuz-seviye.md`](sonsuz-seviye.md)) | `feature/sonsuz-seviye` |
| [ ] | F4 Bahşiş kavanozu, bekleme köşesi, dekor | `feature/yukseltme-dekor` |
| [ ] | F5 Oyun içi 4 dil + RTL (1/3 menüler, Profil, Fişlerim, İzinler `feature/oyun-i18n`; 2/3 veri adları `feature/oyun-i18n-veri-adlari`; 3/3 oyun ekranı) | `feature/oyun-i18n` |
| [ ] | F6 Başarımlar, günlük görev | `feature/basarimlar` |
| [ ] | F7 Android derlemesi (`bun run tauri android init/build`) | `feature/android` |
| [ ] | F8 Sonsuz Servis | `feature/sonsuz-servis` |
| [ ] | Son denetim + `v1.0.0` | `feature/final-denetim` |

Her F görevi aynı kalıpla yazılır (amaç, yapılacaklar, bitti sayılır, test) ve görev başlarken bu belgeye eklenir.

---

## Öğrencinin kendi yapması gerekenler

- [x] Blackboard formu (7 Ekim 23:59, **tek deneme**): eğitmen değerlendirmesi 01.1'de "iki üye de formu süresinde doldurdu"
- [x] Hocayı (`keyvanarasteh`) collaborator olarak davet etmek: collaborator listesinde
- [ ] Her PR'ı inceleyip merge etmek (sürekli)
- [x] `bun run tauri dev` ekran görüntüleri: [`kanit/tauri-dev-batch-01.png`](kanit/tauri-dev-batch-01.png)
- [ ] 9 Ekim 23:59 öncesi GitHub → `master` → Code → Download ZIP → Blackboard'a yükleme (etiketten değil, güncel `master`'dan)
- [x] Hocaya sorulacaklar: (1) PR linki gönderilmez, yalnız ZIP ([Görev 09](tasks/week-3/09-progress-batch-01.task.md) §4); (2) repo adı `pancake-flip` kabul edildi (eğitmen değerlendirmesi 01.1: 10/10)
- [x] Görev 09.1 GitHub ayarları (depo sahibi `RFKaya`; yukarıdaki Faz 0.5 notu)
