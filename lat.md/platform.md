# Platform Desteği

Beş platform hedeflenir: Android, iOS, macOS, Windows ve Linux. Platform bilgisi yalnız `native.ts` içindedir; desteklenmeyen özellik arayüzde hiç görünmez.

## Özellik × platform

Özelliklerin platformlara göre durumu; tablo `native.ts` içindeki destek tablosuyla aynıdır.

| Özellik | Masaüstü ve mobil | Tarayıcı (geliştirme) |
|---|---|---|
| Oyun, tema, dört dil, bilgi sayfaları | destekleniyor | destekleniyor |
| `adisyonKodu` (fiş kodu üretme) | Rust `fis_olustur` | `WEB-` yedeği |
| `fisCoz` (kodu çözme) | Rust `fis_coz` | yok, bölüm çizilmez |
| `ses` (Web Audio) | platforma göre farklı yolla | destekleniyor |
| `kayit` (localStorage) | destekleniyor | destekleniyor |
| `yonetim` (yönetim paneli girişi, oyuncu verisi, ayar sürümleri) | Rust yerel arka uç (SQLite) | yok, yalnız JSON'dan salt okunur ekranlar |
| `izin` (sistem izni ve bildirim) | Rust `permissions_status`, `permission_request`, `bildirim_gonder` | yok, bölüm çizilmez |

Tablo `native.ts → DESTEK` ile aynıdır ve yeni özellikte birlikte güncellenir ([[src/lib/native.ts#destekleniyorMu]], [[docs/platform-destegi.md]]).

## Tarayıcı yedekleri

Tarayıcı beş platformdan biri değildir; geliştirme ve önizleme içindir. Rust yokken `fisOlustur` aynı girdi denetimiyle `WEB-SSS-Y…` üretir; `fisCoz` `YalnizUygulamada` hatası döner ve arayüz bu bölümü hiç çizmez ([[src/lib/native.ts#fisCoz]]).

Yönetim ve izin komutları da tarayıcıda `YalnizUygulamada` döner. Tek istisna `kayitListesi`: JSON verisi olan kaynakları (malzeme, müşteri tipi, ayarlar) salt okunur tek sayfa verir, böylece içerik ekranları tarayıcıda da açılır; oyuncu, fiş, şüpheli kayıt ve denetim kaynakları `YalnizUygulamada` döner ([[src/lib/native.ts#kayitListesi]]).

## Minimum sürümler

Derleme ayarları macOS 10.15, iOS 15.0 ve Android API 24'ü alt sınır sayar; pencere en az 360×640 olur. Ürün kategorisi ve kısa açıklama kurulum paketlerinde görünür ([[src-tauri/tauri.conf.json]]).

## Ses kilidi

Mobil WebView ses motorunu ancak bir dokunuştan sonra açar. Ses motoru ilk ses istendiğinde kurulur, askıdaysa `resume` edilir; ilk ses OYNA dokunuşudur, böylece kısıt kullanıcı eylemiyle aşılır ([[src/lib/oyun/ses.ts]]).
