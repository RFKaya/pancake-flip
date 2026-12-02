# Pancake Flip! Bilgi Grafiği

Bu klasör oyunun ne yaptığını ve neden öyle yaptığını anlatır; kodun kopyası değil, kuralların ve kararların haritasıdır. Kaynak belgeler `docs/` altında, oyun sayıları JSON'dadır.

## Harita

Grafiğin dosyaları ve kapsamları; her giriş ilgili bölümün köküdür.

- [[mimari]] — Katmanlar, native kapısı, yerel arka uç, yayın ve derleme, oyun döngüsü, değişmez kararlar
- [[oyun-mekanigi]] — Hamur, pişme, çevirme, tabak eşleşmesi, para
- [[seviye]] — Sonsuz seviye eğrisi, açılışlar, geliştirici modu
- [[veri]] — Tip sözleşmesi, JSON veri, cihaz kaydı, yönetim verisi, adisyon kodları
- [[arayuz]] — Ekranlar, lobi/oyun sahnesi, yönetim paneli, izinler, dil-yön-tema, dokunma
- [[platform]] — Özellik × platform tablosu, tarayıcı yedekleri ve minimum sürümler
- [[testler]] — Test şartnameleri ve `@lat:` bağları
- [[gorevler]] — Aşamalar, açık işler, çalışma akışı

## Kullanım

Ajanlar bu grafiği `lat search` ve `lat section` ile okur; kaynak koddaki `@lat:` işaretleri bölümleri koda bağlar. Grafik yalnız uygulanmış davranışı anlatır; plan ve öneriler `docs/` içinde kalır.

Değişiklikten sonra `lat check` çalıştırılır: bağlantılar, giriş paragrafları ve test bağları doğrulanır.
