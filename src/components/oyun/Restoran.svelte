<script lang="ts">
  // @lat: [[arayuz#Lobi ve oyun aynı sahne]]
  // Restoran sahnesi: lobi ve oyun AYNI sahnenin iki durumudur (sayfa/kamera geçişi yok). Duvar, tezgâh, tava ve tabak tek kez
  // çizilir; OYNA yalnızca `oyunda` durumunu açar: lobi arayüzü kapanır, oyun arayüzü (fişler, malzeme çubuğu) kısa sürede belirir.
  // Sonsuz oyun: duvarda müşteri fişleri, ortada tava(lar), yakında tabak. Bölüm yok; her başarılı müşteri
  // seviyeyi ilerletir (kurallar: oturum.ts / seviye.ts). Tavalar Tava.svelte'dedir:
  // basılı tut = hamur dök, yukarı kaydır = çevir, aşağı kaydır = tabağa al.
  // Temel kural: tabak bir siparişin BİREBİR aynısı olunca kendiliğinden servis edilir; yanlış tabak asla kabul edilmez.
  import { onDestroy, onMount, untrack } from "svelte";
  import { flip } from "svelte/animate";
  import { fade, fly, scale } from "svelte/transition";
  import { fisKaydet } from "$lib/fisler.svelte";
  import { gelistiriciModuAcik, ilerleme } from "$lib/ilerleme.svelte";
  import { ruhHali } from "$lib/oyun/musteri";
  import { OGRETICI, ogreticiGecmisi, ogreticiMalzemeId, ogreticiSec, testOgreticiGecmisi } from "$lib/oyun/ogretici";
  import { musteriyeVer, oturumIlerlet, oturumSeviyeAyarla, sabirOrani, tabakDurumu, yeniOturum, type OturumOlayi, type SeviyeAtlama } from "$lib/oyun/oturum";
  import type { Hata } from "$lib/oyun/degerlendirme";
  import { rngOlustur } from "$lib/oyun/rng";
  import { sayiKisalt, sonrakiAcilis } from "$lib/oyun/seviye";
  import { cal, coinYagmuru, sesHiziAyarla, sesYukle } from "$lib/oyun/ses";
  import { AYAR, malzeme, tip as tipBul } from "$lib/oyun/veri";
  import sahneAyar from "$lib/veri/sahne.json";
  import GelistiriciPaneli from "./GelistiriciPaneli.svelte";
  import Karakter from "./Karakter.svelte";
  import Ogretici from "./Ogretici.svelte";
  import Tava from "./Tava.svelte";
  import type { Ayrilan, DusenParca, Kalinlik, KazancEtiketi, Musteri, SeviyeBildirimi, Sonuc, SonucMesaji, TabakParcasi, TavaOgreticiDurumu, UcanPara } from "$lib/types";

  let { baslangic = "lobi" }: { baslangic?: "lobi" | "oyun" } = $props();

  // Oyun ekranı yalnızca istemcide yüklenir (client:only), bu yüzden kayıt doğrudan okunabilir
  ilerleme.yukle();
  const rng = rngOlustur(Math.floor(Math.random() * 1e9));
  const gelistirici = gelistiriciModuAcik();

  /** false = lobi (sahne canlı, oyun donuk, tava kilitli), true = servis başladı */
  let oyunda = $state(untrack(() => baslangic === "oyun"));
  let oturum = $state(yeniOturum({ ...ilerleme.veri }));
  let seviyeOgretildi = $state(ilerleme.veri.seviyeOgretildi ?? ilerleme.veri.ilerleme > 0);
  let tabak = $state<TabakParcasi[]>([]);
  let sonuc = $state<SonucMesaji | null>(null);
  let testModu = $state(false);
  let paneAcik = $state(false);
  let tekrar = $state(0);
  let tavaOgretici = $state<TavaOgreticiDurumu[]>(["bos", "bos"]);
  let testOgretici = $state<string[]>([]);
  let bilgiId: string | null = null;
  let bilgiKalan = 0;
  let barDolu = $state(false);
  let bildirim = $state<SeviyeBildirimi | null>(null);
  let gittiNo = $state(0);
  let dusenler = $state<DusenParca[]>([]);
  /** Ödül paraları: teslim anında tabağın (müşterinin önündeki) yerinden üst bardaki gerçek kasaya uçar (sahne koordinatları) */
  let coinler = $state<UcanPara[]>([]);
  /** Kasaya varınca kasanın yanında kısa süre görünen kazanç (+12) */
  let kazancEtiket = $state<KazancEtiketi | null>(null);
  let sayac = 0;
  /** Servis edilmiş / öfkeyle gitmiş müşteriler: tepkilerini göstermek için kısa süre sahnede kalır */
  let ayrilanlar = $state<Ayrilan[]>([]);
  /** Tavada servise hazır krep olan tava sayısı (tabak "buraya koy" diye parlar) */
  let hazirTava = $state(0);
  let copAt = $state(false);
  /** Tabak müşteriye giderken true: oyun zamanı durur, tabağa dokunulamaz */
  let teslimde = $state(false);
  const bekleyenParcalar: TabakParcasi[] = [];
  let teslimZamanlayici: ReturnType<typeof setTimeout> | undefined;
  let teslimAnimasyonu: Animation | null = null;
  let sonucNo = 0;
  let bildirimNo = 0;

  let sahneEl: HTMLElement;
  let tabakEl: HTMLElement;
  let kuleEl: HTMLElement;
  let coinEl: HTMLElement;
  let seviyeEl: HTMLElement;

  const sv = $derived(oturum.sv);
  /** Sahnedeki herkes: bekleyen müşteriler + tepki veren ayrılanlar, geliş sırasıyla (fişi yalnızca bekleyenin vardır) */
  const sahnedekiler = $derived(
    [
      ...oturum.musteriler.map((m) => ({ m, ay: null as Ayrilan | null })),
      ...ayrilanlar.map((a) => ({ m: a.m, ay: a as Ayrilan | null })),
    ].sort((a, b) => a.m.id - b.m.id),
  );
  const yuzu = (m: Musteri, ay: Ayrilan | null) =>
    ay ? (ay.durum === "kizgin" ? "🤬" : ay.yemek ? "😋" : "🤩") : ruhHali(sabirOrani(m), AYAR).yuz;

  /** derece: yalnızca görünüm (servis edilen müşterinin tepkisinin gücü; ödül ve kurallar musteriyeVer'de) */
  function ayrilanEkle(m: Musteri, durum: Ayrilan["durum"], derece?: Sonuc) {
    if (ayrilanlar.some((x) => x.m.id === m.id)) return;
    ayrilanlar.push({ m, durum, yemek: false, derece });
    const a = ayrilanlar[ayrilanlar.length - 1];
    if (durum === "mutlu") setTimeout(() => (a.yemek = true), sahneAyar.mutluYemekMs);
    setTimeout(() => (ayrilanlar = ayrilanlar.filter((x) => x.m.id !== m.id)), durum === "mutlu" ? sahneAyar.mutluMs : sahneAyar.kizginMs);
  }

  const menu = $derived(sv.menu.map(malzeme));
  const tavaSayisi = $derived(sv.tava);
  const olcek = $derived(tavaSayisi > 1 ? 0.62 : 1);
  const doluOran = $derived(barDolu ? 1 : Math.min(1, oturum.ilerleme / sv.gerekenMusteri));
  const ilerlemeYazi = $derived(`${Math.floor(oturum.ilerleme)} / ${sayiKisalt(sv.gerekenMusteri)}`);
  /** Lobideki şef karatahtası: profilde girilen ad (Profil.svelte, "kullanici") ve sıradaki gerçek yenilik */
  const sefAdi = (() => {
    try {
      return (localStorage.getItem("kullanici") ?? "").trim();
    } catch {
      return "";
    }
  })();
  const sonraki = $derived(sonrakiAcilis(oturum.seviye));

  /** Tabaktaki parçaların, siparişin başından kaçı yerli yerinde (fişte ✓ olarak gösterilir) */
  const onek = (parcalar: string[]) => {
    let i = 0;
    while (i < tabak.length && tabak[i].malzeme === parcalar[i]) i++;
    return i;
  };

  /** Tabak şu an hangi müşteriye gidiyor gibi: sipariş önekiyle en çok eşleşen, eşitlikte sabrı en az kalan */
  const hedefIndeks = $derived.by(() => {
    let en = -1;
    let enSayi = -1;
    oturum.musteriler.forEach((m, i) => {
      const n = onek(m.siparis.parcalar);
      if (n > enSayi || (n === enSayi && sabirOrani(m) < sabirOrani(oturum.musteriler[en]))) {
        en = i;
        enSayi = n;
      }
    });
    return en;
  });
  const hedef = $derived(hedefIndeks >= 0 ? oturum.musteriler[hedefIndeks] : null);
  const siradaki = $derived.by(() => {
    if (!hedef) return null;
    const n = onek(hedef.siparis.parcalar);
    return n === tabak.length ? (hedef.siparis.parcalar[tabak.length] ?? null) : null;
  });

  /** Tabak hiçbir siparişe dönüşemiyorsa (yanlış tarif) kırmızı gösterilir ve Boşalt parlar */
  const tabakYanlis = $derived(tabakDurumu(oturum, tabak).durum === "yanlis");
  /** Tavadaki dökme hedefi: tabağın gittiği siparişin istediği kalınlık */
  const hedefKalinlik = $derived(hedef?.siparis.tercih ?? "normal");
  const ogreticiGorulen = $derived(testModu ? testOgretici : ogreticiGecmisi(ilerleme.veri));
  const ogretici = $derived(oyunda && !paneAcik ? ogreticiSec({
    seviye: oturum.seviye,
    seviyeOgretildi,
    krepBekleniyor: !tabakYanlis && (siradaki === "krep" || !oturum.musteriler.length),
    gorulen: ogreticiGorulen,
    tavalar: tavaOgretici.slice(0, tavaSayisi),
    siradaki: tabakYanlis ? null : siradaki,
    hedef: hedef && !tabakYanlis && siradaki === "krep" ? { tercih: hedef.siparis.tercih } : null,
    fisler: oturum.musteriler.map((m) => ({ id: m.id, tip: m.tip, krep: krepSayisi(m), parca: m.siparis.parcalar.length })),
    teslimde,
    yogunSaat: oturum.yogunKalan > 0,
    seri: oturum.seri,
  }) : null);
  const agirCekim = $derived(ogretici !== null && ogretici.yavaslat !== false);
  const oyunHizi = $derived(agirCekim ? sahneAyar.ogretici.hiz : 1);

  function ogreticiTamamla(id: string) {
    if (ogreticiGorulen.includes(id)) return;
    if (testModu) testOgretici = [...testOgretici, id];
    else ilerleme.ogreticiTamamla(id);
  }

  function dokumTamam(sira: number, kalinlik: Kalinlik) {
    if (sira === 1) ogreticiTamamla(OGRETICI.ikinciTava);
    if (siradaki === "krep" && !tabakYanlis && hedefKalinlik !== "normal" && kalinlik === hedefKalinlik) ogreticiTamamla(OGRETICI.kalinlik);
  }

  const fisVurgusu = (id: number) => ogretici?.hedef.tur === "fis" && (ogretici.hedef.musteri === undefined || ogretici.hedef.musteri === id);

  // Alt menü lobide sahnenin altında durur, oyun başlayınca aynı yerdeki malzeme çubuğuna yer açar (AppNav.svelte kaydırır)
  $effect(() => {
    document.body.toggleAttribute("data-oyunda", oyunda);
  });
  $effect(() => sesHiziAyarla(oyunHizi));
  onDestroy(() => {
    document.body?.removeAttribute("data-oyunda");
    sesHiziAyarla(1);
    teslimIptal();
  });

  function oyna() {
    oyunda = true;
    cal("tikla");
  }

  // ---- Oyun döngüsü: tek rAF, dt ile ----
  onMount(() => {
    sesYukle();
    let id = 0;
    let son = performance.now();
    const kare = (n: number) => {
      const dt = Math.min(0.1, (n - son) / 1000);
      son = n;
      if (!paneAcik && oyunda && !teslimde) {
        const bilgi = ogretici?.sureli ? ogretici.id : null;
        if (bilgi !== bilgiId) {
          bilgiId = bilgi;
          bilgiKalan = sahneAyar.ogretici.bilgiSn;
        }
        olaylar(oturumIlerlet(oturum, dt * oyunHizi, rng));
        if (bilgi) {
          bilgiKalan -= dt;
          if (bilgiKalan <= 0) ogreticiTamamla(bilgi);
        }
        ruhSesleri();
      }
      id = requestAnimationFrame(kare);
    };
    id = requestAnimationFrame(kare);
    return () => cancelAnimationFrame(id);
  });

  /** Müşteri sabırsızlandıkça kısa karakter sesleri (her eşikte bir kez): 0 → sabırsız (tık tık) → sinirli (homurtu) */
  const ruhSeviyesi = new Map<number, number>();
  function ruhSesleri() {
    for (const m of oturum.musteriler) {
      const oran = sabirOrani(m);
      const sv = oran < 0.2 ? 2 : oran < 0.4 ? 1 : 0;
      if (sv > (ruhSeviyesi.get(m.id) ?? 0)) {
        ruhSeviyesi.set(m.id, sv);
        cal(sv === 2 ? "homurtu" : "sabirsiz");
      }
    }
  }

  function olaylar(liste: OturumOlayi[]) {
    for (const o of liste) {
      if (o.tur === "geldi") {
        cal("musteri"); // sipariş fişi de aynı anda belirir
        kontrolEt(false);
      } else if (o.tur === "gitti") {
        ayrilanEkle(o.musteri, "kizgin");
        gittiNo++;
        cal("uzgun");
        const no = gittiNo;
        setTimeout(() => {
          if (gittiNo === no) gittiNo = 0;
        }, 1400);
      }
    }
  }

  // ---- Efektler ----
  const anim = (el: Element | undefined, kf: Keyframe[], ms: number) => el?.animate(kf, { duration: ms, easing: "ease-out" });

  /** Hafif ekran titreşimi (yalnızca transform) */
  function salla(siddet: number) {
    const g = 5 * siddet;
    anim(sahneEl, [
      { transform: "translate(0,0)" }, { transform: `translate(${-g}px, ${g * 0.6}px)` },
      { transform: `translate(${g * 0.8}px, ${-g * 0.4}px)` }, { transform: `translate(${-g * 0.4}px, 0)` }, { transform: "translate(0,0)" },
    ], 260);
  }

  function tabakZipla(g = 1) {
    anim(tabakEl, [
      { transform: "none" }, { transform: `translateY(${6 * g}px) scale(${1 + 0.05 * g}, ${1 - 0.08 * g})` },
      { transform: `translateY(${-4 * g}px) scale(${1 - 0.02 * g}, ${1 + 0.04 * g})` }, { transform: "none" },
    ], 320);
  }

  /** Tava krebi tabağa kaydırdı */
  function tabagaGeldi(p: TabakParcasi) {
    if (teslimde) { // teslim sürerken tavadan gelen krep, teslim bitince tabağa eklenir
      bekleyenParcalar.push(p);
      return;
    }
    if (tabak.length >= AYAR.tabakMax) return;
    tabak.push(p);
    tabakZipla(1.2);
    salla(0.5);
    cal("plop"); // krep tabağa temas etti
    cal("boing"); // tabağın zıplamasıyla birlikte
    kontrolEt(true);
  }

  /**
   * Tabaktaki parçaların dikey yerleşimi (px, tabağa göre). Krep, tava ile aynı eğimde bir elips olarak çizilir;
   * her yeni katman bir önceki yüzeyin hemen üstünde durur, böylece en üstteki krebin yüzeyi her zaman tam görünür.
   */
  const katmanlar = $derived.by(() => {
    const K = sahneAyar.katman;
    let z = 0;
    return tabak.map((p) => {
      if (p.malzeme === "krep") {
        z += K[p.kalinlik ?? "normal"];
        return { p, y: z, d: K[p.kalinlik ?? "normal"] };
      }
      const y = z + K.yukseklik * 0.32; // topping krebin üst yüzeyine konur
      z += K.ek;
      return { p, y, d: 0 };
    });
  });
  const tabakYuksek = $derived(katmanlar.reduce((z, k) => z + (k.p.malzeme === "krep" ? k.d : sahneAyar.katman.ek), 0));

  /** Krep tabağın neresine düşecek: yığının üstündeki yeni katmanın yüzey merkezi (tavadaki krebin merkeziyle aynı nokta) */
  function tabakHedef() {
    if (!kuleEl) return null;
    const r = kuleEl.getBoundingClientRect();
    const K = sahneAyar.katman;
    return { x: r.left + r.width / 2, y: r.top - tabakYuksek - K.normal - K.yukseklik / 2 };
  }

  function koy(id: string) {
    if (teslimde) return;
    if (tabak.length >= AYAR.tabakMax) return;
    const beklenen = siradaki === id;
    tabak.push({ malzeme: id });
    dusenler.push({ id: ++sayac, ikon: malzeme(id).ikon });
    if (dusenler.length > 4) dusenler.shift();
    tabakZipla(0.8);
    // Malzeme sesi türüne göre; yanlış tabakta bunun yerine kontrolEt "boop" çalar (iki ses üst üste binmesin)
    if (tabakDurumu(oturum, tabak).durum !== "yanlis") {
      if (beklenen) ogreticiTamamla(ogreticiMalzemeId(id));
      const m = malzeme(id);
      cal(id.includes("krema") ? "krema" : m.kategori === "sos" ? "squish" : m.kategori === "dolgu" ? "meyve" : "serpme");
      cal("tik");
    }
    kontrolEt(true);
  }

  function bosalt() {
    if (!tabak.length || teslimde) return;
    tabak = [];
    tabakZipla(0.6);
    cal("bonk");
    copAt = true;
    setTimeout(() => (copAt = false), 380);
  }

  const YAZI: Record<Sonuc, string> = { perfect: "MÜKEMMEL!", great: "HARİKA", good: "İYİ", olmadi: "BU DEĞİL! 😅" };

  function nedenYazisi(ilk: Hata | undefined): string {
    if (!ilk) return "";
    switch (ilk.tur) {
      case "eksik": return `Eksik: ${malzeme(ilk.malzeme).ad}`;
      case "fazla": return `Fazla: ${malzeme(ilk.malzeme).ad}`;
      case "yanlis": return `${malzeme(ilk.malzeme).ad} yanlıştı`;
      case "sira": return "Sıra hatası";
      case "cig": return `${ilk.sira}. krep çiğ`;
      case "fazlaPismis": return `${ilk.sira}. krep fazla pişti`;
      case "kalinlik": return `${ilk.sira}. krep ${ilk.istenen === "ince" ? "ince" : "kalın"} olmalıydı`;
    }
  }

  /** musteri: tabağın gittiği müşteri (yalnızca görünüm: yanlış tabakta o müşteri kısaca duraksar) */
  function sonucGoster(s: Sonuc, neden: string, kazanc: number, musteri?: number) {
    const no = ++sonucNo;
    sonuc = { s, neden, kazanc, musteri };
    setTimeout(() => {
      if (sonucNo === no) sonuc = null;
    }, 1500);
  }

  /**
   * Tabak her değiştiğinde (krep indi, malzeme kondu) ya da müşteri gelince çağrılır.
   * Birebir doğru tabak → hemen servis. Yanlış tabak → kısa "Bu değil!" uyarısı (yalnızca oyuncu tabağı değiştirdiyse).
   * Servis tabağı boşalttığı için aynı tabak iki kez ödül veremez.
   */
  function kontrolEt(oyuncuDegistirdi: boolean) {
    const d = tabakDurumu(oturum, tabak);
    if (d.durum === "dogru") teslimBaslat();
    else if (d.durum === "yanlis" && oyuncuDegistirdi) {
      sonucGoster("olmadi", nedenYazisi(d.degerlendirme.hatalar[0]), 0, hedef?.id);
      cal("boop");
      anim(tabakEl, [{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(7px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(0)" }], 320);
    }
  }

  /**
   * Teslim akışı: son parça kondu → kısa bekleme (krepler tabakta görünür kalır) → tabak, üzerindeki kreplerle birlikte
   * müşteriye uçar (aynı eleman hareket ettiği için krepler tabaktan ayrılmaz) → müşteri alınca sipariş tamamlanır ve temizlenir.
   * Teslim sürerken oyun zamanı durur (müşteri giderek siparişi bozmasın) ve tabağa dokunulamaz.
   */
  function teslimBaslat() {
    if (teslimde) return;
    const d = tabakDurumu(oturum, tabak);
    if (d.durum !== "dogru") return;
    const hedefId = d.musteri.id;
    const hiz = seviyeOgretildi ? 1 : sahneAyar.ogretici.hiz;
    teslimde = true;
    teslimZamanlayici = setTimeout(() => ucur(hedefId, hiz), sahneAyar.teslimBeklemeMs / hiz);
  }

  function ucur(musteriId: number, hiz: number) {
    const kisi = sahneEl?.querySelector(`[data-m="${musteriId}"]`);
    if (!kisi || !tabakEl) return teslimBitir(null);
    const a = tabakEl.getBoundingClientRect();
    const b = kisi.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height * 0.7 - (a.top + a.height * 0.55);
    cal("whoosh");
    const an = teslimAnimasyonu = tabakEl.animate(
      [
        { transform: "none", offset: 0 },
        { transform: "translateY(-12px) scale(1.05)", offset: 0.2, easing: "ease-in-out" },
        { transform: `translate(${dx}px, ${dy}px) scale(0.42)`, offset: 1 },
      ],
      { duration: sahneAyar.teslimUcusMs / hiz, easing: "ease-in", fill: "forwards" },
    );
    an.onfinish = () => teslimBitir(an);
  }

  /** Müşteri tabağı aldı: sipariş şimdi tamamlanır, tabak + krepler kaldırılır, boş tabak geri gelir */
  function teslimBitir(an: Animation | null) {
    teslim();
    an?.cancel();
    teslimAnimasyonu = null;
    teslimde = false;
    anim(tabakEl, [{ transform: "translateY(26px) scale(0.85)", opacity: 0 }, { transform: "none", opacity: 1 }], 260);
    for (const p of bekleyenParcalar.splice(0)) tabagaGeldi(p);
  }

  function teslimIptal() {
    clearTimeout(teslimZamanlayici);
    teslimAnimasyonu?.cancel();
    teslimAnimasyonu = null;
    teslimde = false;
    bekleyenParcalar.length = 0;
  }

  function teslim() {
    const servisSeviyesi = oturum.seviye;
    const d = tabakDurumu(oturum, tabak);
    const servis = d.durum === "dogru" ? d.musteri : null;
    const r = musteriyeVer(oturum, tabak);
    if (!r) return;
    seviyeOgretildi = oturum.seviye === servisSeviyesi;
    if (servis) ayrilanEkle(servis, "mutlu", r.sonuc);
    sonucGoster(r.sonuc, "", r.kazanc);

    // Ödül: paralar müşterinin önündeki tabaktan üst bardaki kasaya uçar; vardıklarında kasa zıplar ve kazanç yazar.
    // Yalnızca görünüm: kazanç ve bakiye musteriyeVer'de zaten hesaplandı.
    if (r.sonuc !== "olmadi") {
      const n = r.sonuc === "perfect" ? 6 : 3;
      const varis = paraUcur(n);
      const no = ++sayac;
      setTimeout(() => {
        anim(coinEl, [{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], 300);
        kazancEtiket = { id: no, deger: r.kazanc };
      }, varis);
      setTimeout(() => {
        if (kazancEtiket?.id === no) kazancEtiket = null;
      }, varis + 1100);
      setTimeout(() => coinYagmuru(n), 140);
    }
    if (r.sonuc === "perfect") salla(1);
    tabak = [];
    cal(r.sonuc === "perfect" ? "perfect" : "great"); // başarı: en yüksek öncelik
    setTimeout(() => cal("yay"), 280); // müşteri tepkisi
    if (r.seviyeAtladi.length) seviyeAtlandi(r.seviyeAtladi);
    if (!testModu) ilerleme.oturumKaydet(oturum, seviyeOgretildi);
  }

  /** n parayı tabağın şu anki yerinden (teslimde müşterinin önü) kasaya uçurur; son paranın varış süresini (ms) döner */
  function paraUcur(n: number): number {
    const UCUS = 620;
    const ARA = 55;
    if (!sahneEl || !tabakEl || !coinEl) return 350;
    // Azaltılmış harekette uçan para yok (gizli para animationend almaz, DOM'da birikirdi); kazanç yine kasanın yanında yazar
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return 350;
    const s = sahneEl.getBoundingClientRect();
    const a = tabakEl.getBoundingClientRect();
    const c = coinEl.getBoundingClientRect();
    const x = a.left + a.width / 2 - s.left;
    const y = a.top + a.height * 0.4 - s.top;
    const tx = c.left + 16 - s.left;
    const ty = c.top + c.height / 2 - s.top;
    for (let i = 0; i < n; i++) coinler.push({ id: ++sayac, x: x + (i - (n - 1) / 2) * 16, y, tx, ty, gec: i * ARA });
    return UCUS + (n - 1) * ARA;
  }

  /** LEVEL UP: kısa, oyunu bölmeyen geri bildirim (çubuk dolar, seviye zıplar, başlık belirir) */
  function seviyeAtlandi(liste: SeviyeAtlama[]) {
    const son = liste[liste.length - 1];
    const kil = [...liste].reverse().find((x) => x.kilometre)?.kilometre ?? null;
    const no = ++bildirimNo;
    bildirim = { id: no, seviye: son.seviye, baslik: kil?.baslik ?? "", alt: kil?.alt ?? "", acilanlar: liste.flatMap((x) => x.acilanlar) };
    barDolu = true;
    setTimeout(() => (barDolu = false), 520);
    anim(seviyeEl, [{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], 480);
    setTimeout(() => cal("levelup"), 450); // başarı sesinin ardından
    salla(kil ? 1.2 : 0.7);
    // Fişlerim: her kilometre taşında ve her 10. seviyede adisyon (Rust fis_olustur; "bolum" alanı artık seviyedir)
    if (!testModu) for (const x of liste) if (x.kilometre || x.seviye % 10 === 0) fisKaydet(x.seviye, 3, oturum.toplamCoin).catch(() => {});
    setTimeout(() => {
      if (bildirim?.id === no) bildirim = null;
    }, (kil ? 2800 : 1800) + 500); // şerit, başarı damgasının ardından 0,5 sn gecikmeyle girer
  }

  // ---- Geliştirici modu (yalnızca test amaçlı; docs/sonsuz-seviye.md §Geliştirici modu) ----
  function testSeviyesi(seviye: number) {
    teslimIptal();
    testModu = true;
    oturumSeviyeAyarla(oturum, seviye);
    seviyeOgretildi = false;
    testOgretici = testOgreticiGecmisi(oturum.seviye);
    tavaOgretici = ["bos", "bos"];
    bilgiId = null;
    ayrilanlar = [];
    tabak = [];
    sonuc = null;
    bildirim = null;
    tekrar++;
  }

  function testSifirla() {
    testSeviyesi(1);
    oturum.toplamMusteri = 0;
    oturum.toplamCoin = 0;
  }

  function kayitUygula() {
    ilerleme.seviyeUygula(oturum.seviye, oturum.ilerleme, seviyeOgretildi);
    testModu = false;
  }

  function testtenCik() {
    teslimIptal();
    ilerleme.yukle();
    oturum = yeniOturum({ ...ilerleme.veri });
    seviyeOgretildi = ilerleme.veri.seviyeOgretildi ?? ilerleme.veri.ilerleme > 0;
    testModu = false;
    tavaOgretici = ["bos", "bos"];
    bilgiId = null;
    ayrilanlar = [];
    tabak = [];
    tekrar++;
  }

  function kaydiSil() {
    ilerleme.sifirla();
    testtenCik();
  }

  // ---- Görünüm yardımcıları ----
  const krepSayisi = (m: Musteri) => m.siparis.parcalar.filter((id) => id === "krep").length;
  const ekler = (m: Musteri) => m.siparis.parcalar.filter((id) => id !== "krep").map((id) => malzeme(id).ad);
  const i_hedef = (m: Musteri) => hedef?.id === m.id;
  const ruh = (m: Musteri) => (sabirOrani(m) > 0.5 ? "iyi" : sabirOrani(m) > 0.25 ? "orta" : "kotu");
</script>

<div class="sahne-cerceve">
<div class="sahne" dir="ltr" class:agir-cekim={agirCekim} style:--ogretici-yakinlik={sahneAyar.ogretici.yakinlik} bind:this={sahneEl}>
  <header class="ust">
    <button class="geri" class:gizli={!oyunda} onclick={() => { oyunda = false; cal("tikla"); }} aria-label="Lobiye dön" tabindex={oyunda ? 0 : -1}>←</button>
    <span class="seviye" bind:this={seviyeEl} title={`Seviye ${oturum.seviye}`}>LEVEL {sayiKisalt(oturum.seviye)}</span>
    {#if testModu}<span class="test-rozet">TEST</span>{/if}
    {#if oturum.seri >= 2}<span class="seri" class:ogretici-vurgusu={ogretici?.hedef.tur === "seri"} title="Üst üste başarılı müşteri">🔥 {oturum.seri}</span>{/if}
    <span class="bosluk"></span>
    <span class="para-kap">
      <span class="para" bind:this={coinEl}>🪙 {sayiKisalt(oturum.toplamCoin)}</span>
      {#if kazancEtiket}{#key kazancEtiket.id}<span class="kazanc-etiket" aria-hidden="true">+{kazancEtiket.deger}</span>{/key}{/if}
    </span>
    <span class="lobi-ust" class:gizli={oyunda}>
      <a class="yuvarlak" href="/hakkinda" aria-label="Nasıl oynanır" tabindex={oyunda ? -1 : 0}>?</a>
      <a class="yuvarlak" href="/profil" aria-label="Ayarlar ve profil" tabindex={oyunda ? -1 : 0}>⚙</a>
    </span>
    {#if gelistirici}
      <button class="dev" onclick={() => (paneAcik = !paneAcik)} aria-label="Geliştirici paneli">🛠</button>
    {/if}
  </header>

  <div class="ilerleme" class:gizli={!oyunda} aria-label={`Sonraki seviyeye ${ilerlemeYazi} müşteri`}>
    <div class="cubuk"><div class="dolu" class:dolu-tam={barDolu} style:transform={`scaleX(${doluOran})`}></div></div>
    <span class="ilerleme-yazi">{ilerlemeYazi} müşteri</span>
  </div>

  <!-- Duvar (katmanlar arkadan öne): duvar kağıdı → arka masalar → raf/saat → müşteriler + fişleri → tezgâh kenarı -->
  <div class="duvar">
    <div class="kagit" aria-hidden="true"></div>
    <div class="arka-masalar" aria-hidden="true">
      <span class="masa-a ma1"><i class="sandalye"></i><i class="konuk">🧑‍🦱</i><i class="tabla"></i><i class="ayak"></i></span>
      <span class="masa-a ma2"><i class="sandalye"></i><i class="konuk">👵</i><i class="tabla"></i><i class="ayak"></i></span>
    </div>
    <div class="saat" aria-hidden="true"><i class="ibre ak"></i><i class="ibre yel"></i></div>
    <div class="raf-ust" aria-hidden="true">
      <span class="r-bitki">🪴</span>
      <span class="r-tabaklar"><i></i><i></i><i></i></span>
      <span class="r-kavanoz"><i></i></span>
      <span class="r-sus">🥞</span>
      <b class="tahta"></b>
    </div>

    <div class="tabela" class:gizli={oyunda} aria-hidden="true">
      <span class="ip sol"></span><span class="ip sag"></span>
      <b>pancake<em>flip</em></b>
    </div>

    <!-- Lobi: şef tezgâhın başında, yanında kendi karatahtası (gerçek kayıt: ad, seviye ilerlemesi, sıradaki yenilik) -->
    <div class="sef" class:gizli={oyunda} aria-hidden={oyunda}>
      <div class="kisi sef-kisi"><Karakter kimlik={0} yuz="👨‍🍳" /></div>
      <div class="karatahta">
        <b class="sef-ad">Şef{sefAdi ? ` ${sefAdi}` : ""}</b>
        <span class="sef-seviye">Seviye {sayiKisalt(oturum.seviye)} <i>→ {sayiKisalt(oturum.seviye + 1)} · {ilerlemeYazi}</i></span>
        <span class="sef-cubuk"><i style:transform={`scaleX(${doluOran})`}></i></span>
        {#if oturum.toplamMusteri === 0}<small>İlk müşterin kapıda!</small>
        {:else if sonraki.length}<small class="sef-yeni">Sıradaki: {sonraki[0].ikon} {sonraki[0].ad}</small>{/if}
      </div>
    </div>

    <div class="musteriler" class:gizli={!oyunda}>
      {#each sahnedekiler as { m, ay } (m.id)}
        {@const t = tipBul(m.tip)}
        {@const oran = sabirOrani(m)}
        {@const dogru = onek(m.siparis.parcalar)}
        {@const ek = ekler(m)}
        <div class="kolon" class:hedef={!ay && i_hedef(m)} class:coklu={oturum.musteriler.length > 1} animate:flip={{ duration: 260 }} in:fly={{ y: 26, duration: 320 }} out:fade={{ duration: 180 }}>
          {#if !ay}
            <aside
              class="fis {ruh(m)}"
              class:hedef={i_hedef(m) && oturum.musteriler.length > 1}
              class:ozel={m.tip !== "normal"}
              class:ogretici-vurgusu={fisVurgusu(m.id)}
              aria-label="Sipariş"
              out:fade={{ duration: 120 }}
            >
              <i class="igne"></i>
              <!-- Fiş, müşterinin hemen üstünde durur; kimlik müşterinin kendisidir (fişteki küçük yüz, yer açmak için kaldırıldı) -->
              {#if m.tip !== "normal"}<small class="tip-ad">{t.ikon} {t.ad}</small>{/if}
              <div class="baslik">
                <b class="fis-ust">{krepSayisi(m) === 1 && !ek.length ? "1 sade krep" : `${krepSayisi(m)} krep`}</b>
                <!-- Kalınlık: tercihler açıldıktan sonra her siparişte (tercihsiz sipariş normal ister) -->
                {#if m.siparis.tercih || sv.tercihAcik}
                  {@const k = m.siparis.tercih ?? "normal"}
                  <span class="kalinlik {k}">📏 {k === "ince" ? "İNCE" : k === "kalin" ? "KALIN" : "NORMAL"}</span>
                {/if}
              </div>
              <!-- Uzun siparişte (6+ parça) adlar yazılmaz: kart sahnenin üstünden taşmasın, malzemelerin hepsi şeritte ikon olarak var -->
              {#if ek.length && m.siparis.parcalar.length < 6}<small class="fis-ek">+ {ek.join(", ")}</small>{/if}
              <!-- Tarif şeridi: tabağa konma sırası soldan sağa (alttan üste). Krep yan profilden, kalınlığa göre -->
              <div class="mini" aria-label="Tarif sırası">
                {#each m.siparis.parcalar as id, j}
                  <span class="satir" class:bitti={j < dogru} class:siradaki={i_hedef(m) && j === dogru && siradaki === id}>
                    {#if id === "krep"}<span class="m-krep {m.siparis.tercih ?? 'normal'}"></span>{:else}<span class="m-ek">{malzeme(id).ikon}</span>{/if}
                    {#if j < dogru}<em>✓</em>{/if}
                  </span>
                {/each}
              </div>
              <div class="sabir"><i style:transform={`scaleX(${oran})`}></i></div>
            </aside>
          {/if}
          <div
            class="kisi"
            data-m={m.id}
            class:bulut={!ay && ruh(m) === "kotu"}
            class:memnun={ay?.durum === "mutlu"}
            class:muk={ay?.derece === "perfect"}
            class:harika={ay?.derece === "great"}
            class:itiraz={!ay && sonuc?.s === "olmadi" && sonuc.musteri === m.id}
          >
            <Karakter kimlik={m.id} yuz={yuzu(m, ay)} rozet={m.tip !== "normal" ? t.ikon : ""} durum={ay ? ay.durum : "bekle"} sabirsiz={!ay && oran < 0.4} />
            {#if !ay && oran < 0.4}<span class="dusunce" aria-hidden="true">💭</span>{/if}
          </div>
        </div>
      {/each}
    </div>

    <div class="tezgah-kenar" aria-hidden="true"></div>
    {#if oturum.yogunKalan > 0}
      <div class="yogun" class:ogretici-vurgusu={ogretici?.hedef.tur === "yogun"}>🔥 YOĞUN SAAT {Math.ceil(oturum.yogunKalan)}</div>
    {/if}
  </div>

  <!-- Tezgâh: tava(lar) + tabak -->
  <main class="tezgah" class:cift-sira={menu.length > 4}>
    {#if ogretici}
      <div class="ogretici-konum">
        <Ogretici ikon={ogretici.ikon} baslik={ogretici.baslik} metin={ogretici.metin} />
      </div>
    {/if}
    <!-- Tezgâhın arka sırası: kaşıklık, açılan malzemelerin kapları, peçete kutusu -->
    <!-- Seviye şeridi: başarı damgasından sonra, tezgâhın üst kenarında; müşteri / sipariş fişlerini örtmez -->
    {#if bildirim}
      {#key bildirim.id}
        <div class="lvl" class:kilometre={bildirim.baslik} role="status">
          <div class="lvl-ana">⬆ LEVEL {sayiKisalt(bildirim.seviye)}</div>
          {#if bildirim.baslik}<div class="lvl-baslik">{bildirim.baslik} <span class="lvl-alt">{bildirim.alt}</span></div>{/if}
          {#if bildirim.acilanlar.length}
            <div class="acilan">{#each bildirim.acilanlar as a}<span>{a.ikon} {a.ad}</span>{/each}</div>
          {/if}
        </div>
      {/key}
    {/if}
    <div class="arka-sira" aria-hidden="true">
      <span class="kasiklik"><i class="bardak"></i><em class="k1">🥄</em><em class="k2">🍴</em></span>
      <span class="un"><i></i><b>un</b></span>
      <span class="kaplar">
        {#each menu as m (m.id)}
          <span class="kap" class:parla={siradaki === m.id} style:--c={`var(${m.renkDegiskeni})`} in:scale={{ duration: 360, start: 0.3 }}>
            <i class="kapak"></i><i class="dolgu"></i><b>{m.ikon}</b>
          </span>
        {/each}
      </span>
      <span class="pecete"><i></i><i></i></span>
    </div>

    {#key tekrar}
      <div class="tavalar" class:cift={tavaSayisi > 1}>
        {#each Array(tavaSayisi) as _, i (i)}
          <Tava
            kilit={!oyunda}
            onHazir={(h) => (hazirTava += h ? 1 : -1)}
            seviye={oturum.seviye}
            ipucuAcik={sv.ipucu && oyunda && !ogretici}
            {hedefKalinlik}
            {olcek}
            duraklat={paneAcik || !oyunda}
            sag={tavaSayisi > 1 && i === 1}
            {tabakHedef}
            onTabaga={tabagaGeldi}
            onSalla={salla}
            zamanHizi={oyunHizi}
            ogreticiVurgusu={ogretici?.hedef.tur === "tava" && ogretici.hedef.sira === i}
            onOgreticiDurumu={(durum) => (tavaOgretici[i] = durum)}
            onDokuldu={(kalinlik) => dokumTamam(i, kalinlik)}
          />
        {/each}
      </div>
    {/key}

    <div class="tabak" class:yanlis={tabakYanlis} class:hazir={hazirTava > 0} class:ucuyor={teslimde} class:ogretici-vurgusu={ogretici?.hedef.tur === "tabak"} bind:this={tabakEl}>
      <!-- Katman sırası: tabak (zemin) → krepler / toppingler (üstte, yüzeyleri açık) -->
      <i class="plaka-golge" aria-hidden="true"></i>
      <div class="plaka"></div>
      {#if sonuc}
        {#key sonuc}
          <div class="mesaj {sonuc.s}" role="status">
            <div class="ana">{YAZI[sonuc.s]}</div>
            {#if sonuc.neden}<div class="alt">{sonuc.neden}</div>{/if}
            {#if sonuc.s === "olmadi"}<div class="alt">Boşalt ve yeniden dene</div>{/if}
          </div>
        {/key}
      {/if}
      <div class="kule" class:dolu={katmanlar.length > 0} bind:this={kuleEl} style:--kw={`${sahneAyar.katman.genislik}px`} style:--kh={`${sahneAyar.katman.yukseklik}px`}>
        {#each katmanlar as k, i (i)}
          {#if k.p.malzeme === "krep"}
            <div class="t-krep {k.p.pisme} {k.p.kalinlik ?? 'normal'}" class:yeni={i === katmanlar.length - 1} style:bottom={`${k.y}px`} style:z-index={i + 1} style:--d={`${k.d}px`} style:--kay={`${i % 2 ? 2 : -2}px`}><span class="parlak"></span></div>
          {:else}
            <!-- Ara dolgu (üstünde krep var): yığının kenarından taşar, yoksa üstteki krebin altında kalıp görünmezdi -->
            {@const ara = katmanlar.slice(i + 1).some((x) => x.p.malzeme === "krep")}
            {@const sira = katmanlar.slice(0, i).filter((x) => x.p.malzeme !== "krep").length}
            <div class="t-ek" class:yeni={i === katmanlar.length - 1} class:ara class:sol={ara && sira % 2 === 1} style:bottom={`${k.y}px`} style:z-index={ara ? 60 : i + 1}>{malzeme(k.p.malzeme).ikon}</div>
          {/if}
        {/each}
      </div>
      {#each dusenler as d (d.id)}
        <span class="dusen" onanimationend={() => (dusenler = dusenler.filter((x) => x.id !== d.id))}>{d.ikon}</span>
      {/each}
    </div>

    <span class="tabak-yigini" class:gizli={!oyunda} aria-hidden="true"><i></i><i></i><i></i></span>
    <button class="cop" class:gizli={!oyunda} tabindex={oyunda ? 0 : -1} class:parla={tabakYanlis} class:acik={copAt || tabak.length > 0} onpointerdown={bosalt} aria-label="Tabağı çöpe at">
      <i class="cop-kapak"></i><i class="cop-govde"></i>
    </button>
  </main>

  <!-- Ödül paraları: sahne düzeyinde, tabaktan (müşterinin önü) üst bardaki kasaya uçar; animasyon bitince kaldırılır -->
  {#each coinler as c (c.id)}
    <span
      class="coin"
      style:left={`${c.x}px`}
      style:top={`${c.y}px`}
      style:--tx={`${c.tx - c.x}px`}
      style:--ty={`${c.ty - c.y}px`}
      style:animation-delay={`${c.gec}ms`}
      onanimationend={() => (coinler = coinler.filter((x) => x.id !== c.id))}
      aria-hidden="true">🪙</span>
  {/each}

  {#if gittiNo}
    <div class="gitti">😞 Müşteri gitti</div>
  {/if}


  <button class="oyna" class:gizli={oyunda} onclick={oyna} tabindex={oyunda ? -1 : 0}>
    <span class="ok" aria-hidden="true">▶</span> OYNA
  </button>

  <footer class="alt-bar" class:cift-sira={menu.length > 4} class:tepsi={menu.length > 0} class:gizli={!oyunda} inert={!oyunda}>
    <div class="malzemeler">
      {#each menu as m (m.id)}
        <button class="dugme" class:parlak={siradaki === m.id} class:ogretici-vurgusu={ogretici?.hedef.tur === "malzeme" && ogretici.hedef.id === m.id} onpointerdown={() => koy(m.id)}>
          <span>{m.ikon}</span><small>{m.ad}</small>
        </button>
      {/each}
    </div>
  </footer>

  {#if gelistirici && paneAcik}
    <GelistiriciPaneli
      {oturum}
      {testModu}
      kapat={() => (paneAcik = false)}
      seviyeAyarla={testSeviyesi}
      sifirla={testSifirla}
      {kayitUygula}
      {testtenCik}
      {kaydiSil}
    />
  {/if}
</div>
</div>

<style>
  .sahne-cerceve { max-width: 480px; margin-inline: auto; overflow: clip; }
  .sahne {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    height: 100dvh;
    padding: calc(8px + env(safe-area-inset-top)) 12px calc(8px + env(safe-area-inset-bottom));
    overflow: hidden;
    color: var(--yazi);
    background: linear-gradient(180deg, var(--sahne-duvar) 0%, var(--sahne-duvar-koyu) 100%);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    scale: 1;
    transform-origin: 50% 55%;
    transition: scale 200ms ease-out;
  }
  .sahne.agir-cekim { scale: var(--ogretici-yakinlik); }
  /* Arka planı soldur. Tava, tabak ve sipariş fişleri bu katmanın üstünde kalır. */
  .sahne::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
    opacity: 0;
    -webkit-backdrop-filter: saturate(0.76);
    backdrop-filter: saturate(0.76);
    transition: opacity 200ms ease-out;
  }
  .sahne.agir-cekim::after { opacity: 1; }
  @media (prefers-reduced-motion: reduce) {
    .sahne, .sahne.agir-cekim { scale: 1; transition: none; }
    .sahne::after { transition: none; }
  }

  /* Lobi ↔ oyun: yalnızca opacity/transform, kısa; sahne (kamera, tava, tabak) yerinde kalır */
  .gizli { opacity: 0; pointer-events: none; }
  .musteriler, .tabela, .lobi-ust, .geri, .oyna, .alt-bar, .sef, .ilerleme, .tabak-yigini, .cop { transition: opacity 0.3s ease, transform 0.3s ease; }
  .musteriler.gizli { transform: translateY(12px); }
  /* OYNA'ya basınca şef kenara çekilir, yerini müşteriler alır (yalnızca opacity / transform, gecikme yok) */
  .sef.gizli { transform: translateX(-18px); }
  .alt-bar.gizli { transform: translateY(24px); }
  .lobi-ust { display: flex; gap: 6px; }
  .lobi-ust.gizli { position: absolute; right: 0; }
  .geri.gizli { position: absolute; left: 0; }
  .yuvarlak { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--kart); border: 1px solid var(--kenar); box-shadow: 0 3px 0 var(--kenar); color: var(--yazi); font-size: 17px; font-weight: 900; text-decoration: none; }
  .yuvarlak:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--kenar); }

  .tabela { position: absolute; left: 50%; top: 40px; z-index: 3; padding: 8px 18px 10px; border-radius: 14px; background: linear-gradient(180deg, var(--krep-iyi), color-mix(in srgb, var(--krep-iyi) 70%, black)); box-shadow: 0 5px 0 rgb(0 0 0 / 0.18), inset 0 2px 0 rgb(255 255 255 / 0.18); transform-origin: 50% -26px; translate: -50% 0; animation: salin 4.5s ease-in-out infinite; }
  .tabela b { display: block; color: var(--ust-yazi); font-size: 24px; font-weight: 900; letter-spacing: -0.5px; white-space: nowrap; text-shadow: 0 2px 0 color-mix(in srgb, var(--renk-koyu) 45%, transparent); }
  /* Tabela tahtası: iç çerçeve ve ahşap damarı; ipler çivilere bağlı */
  .tabela::before { content: ""; position: absolute; inset: 4px; border-radius: 10px; border: 1.5px solid color-mix(in srgb, var(--ust-yazi) 28%, transparent); background: repeating-linear-gradient(180deg, transparent 0 7px, color-mix(in srgb, var(--renk-koyu) 10%, transparent) 7px 8px); pointer-events: none; }
  .ip::before { content: ""; position: absolute; left: -3px; top: -3px; width: 8px; height: 8px; border-radius: 50%; background: var(--sahne-tava-koyu); box-shadow: 0 1px 0 color-mix(in srgb, var(--ust-yazi) 50%, transparent); }
  .tabela em { font-style: normal; color: var(--renk-logo); }
  .ip { position: absolute; top: -26px; width: 2px; height: 28px; background: var(--sahne-tezgah-koyu); }
  .ip.sol { left: 22px; transform: rotate(14deg); }
  .ip.sag { right: 22px; transform: rotate(-14deg); }

  /* OYNA: alt menünün hemen üstünde; basınca kaybolur, yerini (alt menüyle birlikte) malzeme çubuğu alır */
  .oyna { position: absolute; left: 50%; bottom: calc(62px + 14px + env(safe-area-inset-bottom)); z-index: 12; display: flex; align-items: center; justify-content: center; gap: 10px; width: min(calc(100% - 48px), 300px); padding: 14px 24px; border: 0; border-radius: 999px; background: linear-gradient(180deg, color-mix(in srgb, var(--renk-ana) 80%, white) 0%, var(--renk-ana) 55%); color: var(--renk-ana-yazi); box-shadow: 0 7px 0 color-mix(in srgb, var(--renk-ana) 55%, black), 0 12px 20px rgb(0 0 0 / 0.18), inset 0 2px 0 rgb(255 255 255 / 0.35); font-size: 28px; font-weight: 900; letter-spacing: 2px; translate: -50% 0; -webkit-tap-highlight-color: transparent; animation: cagir 2.4s ease-in-out infinite; }
  .oyna.gizli { animation: none; transform: translateY(12px); }
  /* ▶ krem bir yuvarlak içinde çilek renginde; üstte parlak cila, ara sıra üstünden ışık geçer */
  .oyna .ok { display: grid; place-items: center; width: 34px; height: 34px; padding-left: 3px; border-radius: 50%; background: var(--ust-yazi); color: var(--vurgu); font-size: 17px; box-shadow: 0 3px 0 color-mix(in srgb, var(--renk-ana) 55%, black); }
  .oyna { overflow: hidden; text-shadow: 0 2px 0 color-mix(in srgb, var(--renk-ana) 55%, black); }
  .oyna::before { content: ""; position: absolute; left: 14px; right: 14px; top: 4px; height: 38%; border-radius: 999px; background: linear-gradient(180deg, rgb(255 255 255 / 0.32), transparent); pointer-events: none; }
  .oyna::after { content: ""; position: absolute; top: 0; bottom: 0; left: -40%; width: 30%; background: linear-gradient(100deg, transparent, rgb(255 255 255 / 0.35), transparent); transform: translateX(0) skewX(-18deg); pointer-events: none; animation: isilti 4.8s ease-in-out 1.2s infinite; }
  .oyna:active { animation: none; transform: translateY(6px) scale(0.96); background: linear-gradient(180deg, var(--renk-ana) 0%, color-mix(in srgb, var(--renk-ana) 85%, black) 100%); box-shadow: 0 1px 0 color-mix(in srgb, var(--renk-ana) 55%, black), 0 4px 10px rgb(0 0 0 / 0.15), inset 0 3px 6px rgb(0 0 0 / 0.18); }
  .oyna:focus-visible { outline: 3px solid var(--renk-logo); outline-offset: 4px; }
  @keyframes cagir { 0%, 70%, 100% { transform: translateY(0) scale(1); } 80% { transform: translateY(-5px) scale(1.03); } 90% { transform: translateY(0) scale(0.99); } }
  @keyframes salin { 0%, 100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
  @keyframes isilti { 0%, 70% { transform: translateX(0) skewX(-18deg); } 100% { transform: translateX(560%) skewX(-18deg); } }
  @media (prefers-reduced-motion: reduce) { .oyna, .tabela, .oyna::after { animation: none; } .oyna::after { display: none; } }

  .ust { position: relative; z-index: 10; display: flex; flex: none; height: 40px; align-items: center; gap: 8px; width: 100%; }
  .bosluk { flex: 1; }
  .geri { border: 1px solid var(--kenar); display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: var(--kart); border: 1px solid var(--kenar); font-size: 18px; }
  .seviye { max-width: 150px; padding: 5px 12px; overflow: hidden; border-radius: 999px; background: var(--renk-ana); color: var(--renk-ana-yazi); font-size: 16px; font-weight: 900; letter-spacing: 0.5px; white-space: nowrap; text-overflow: ellipsis; }
  .seri { padding: 4px 8px; border-radius: 999px; background: var(--kart); border: 1px solid var(--kenar); font-size: 13px; font-weight: 800; }
  .test-rozet { padding: 3px 8px; border-radius: 6px; background: var(--vurgu); color: var(--renk-ana-yazi); font-size: 11px; font-weight: 900; }
  .para-kap { position: relative; }
  .kazanc-etiket { position: absolute; right: calc(100% + 6px); top: 50%; margin-top: -10px; z-index: 12; line-height: 20px; color: var(--basari); font-size: 15px; font-weight: 900; text-shadow: 0 1px 0 var(--kart), 0 -1px 0 var(--kart); white-space: nowrap; pointer-events: none; animation: kazanc 1.1s ease-out forwards; }
  .para { padding: 4px 10px; border-radius: 999px; background: var(--kart); border: 1px solid var(--kenar); font-size: 14px; font-weight: 800; white-space: nowrap; }
  .dev { width: 36px; height: 36px; border-radius: 50%; border: 1px dashed var(--vurgu); background: var(--kart); font-size: 16px; }

  .ilerleme { position: relative; z-index: 10; display: flex; align-items: center; gap: 8px; width: 100%; margin-top: 6px; }
  .cubuk { position: relative; flex: 1; height: 14px; overflow: hidden; border-radius: 8px; background: var(--kart); border: 2px solid var(--kenar); }
  .dolu { width: 100%; height: 100%; border-radius: 6px; background: var(--basari); transform-origin: left center; transition: transform 0.4s ease-out; }
  .dolu-tam { background: var(--renk-logo); }
  .ilerleme-yazi { padding: 2px 8px; border-radius: 999px; background: var(--kart); border: 1px solid var(--kenar); font-size: 12px; font-weight: 800; text-align: center; white-space: nowrap; }

  /* Duvar */
  .duvar { position: relative; flex: none; width: calc(100% + 24px); height: 204px; margin: 6px -12px 0; overflow: hidden; }
  /* Duvar kâğıdı: üstte iki sıcak lamba ışığı, çizgili kâğıt; alt bantta seramik karo, aralarında tahta pervaz */
  .kagit { position: absolute; inset: 0; background: radial-gradient(ellipse 44% 52% at 22% 0, color-mix(in srgb, var(--ust-yazi) 60%, transparent), transparent), radial-gradient(ellipse 44% 52% at 78% 0, color-mix(in srgb, var(--ust-yazi) 48%, transparent), transparent), repeating-linear-gradient(90deg, transparent 0 22px, rgb(255 255 255 / 0.22) 22px 44px) 0 0 / 100% 62% no-repeat; }
  .kagit::before { content: ""; position: absolute; left: 0; right: 0; top: 62%; bottom: 0; background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--ust-yazi) 45%, transparent) 0 1.5px, transparent 1.5px 26px), repeating-linear-gradient(180deg, color-mix(in srgb, var(--ust-yazi) 45%, transparent) 0 1.5px, transparent 1.5px 19px), linear-gradient(180deg, color-mix(in srgb, var(--sahne-tezgah-koyu) 26%, transparent), color-mix(in srgb, var(--sahne-tezgah-koyu) 40%, transparent)); }
  .kagit::after { content: ""; position: absolute; left: 0; right: 0; top: calc(62% - 4px); height: 7px; background: linear-gradient(180deg, color-mix(in srgb, var(--ust-yazi) 70%, var(--sahne-tezgah)) 0 2px, var(--sahne-tezgah) 2px); box-shadow: 0 2px 0 color-mix(in srgb, var(--sahne-tezgah-koyu) 70%, transparent); }

  /* Arka plan: uzakta oturan, sönük konuklar (oyunun önüne geçmesin) */
  .arka-masalar { position: absolute; inset: 0; opacity: 0.55; filter: blur(0.6px); }
  .masa-a { position: absolute; bottom: 22px; width: 64px; height: 62px; }
  .ma1 { right: 16px; } .ma2 { right: 100px; transform: scale(0.85); transform-origin: 50% 100%; }
  .masa-a .tabla { position: absolute; left: 6px; right: 6px; top: 30px; height: 12px; border-radius: 50%; background: var(--sahne-tezgah-koyu); box-shadow: 0 3px 0 rgb(0 0 0 / 0.12); }
  .masa-a .ayak { position: absolute; left: 30px; top: 40px; width: 5px; height: 22px; background: var(--sahne-tezgah-koyu); }
  .masa-a .sandalye { position: absolute; left: 0; top: 24px; width: 12px; height: 26px; border-radius: 6px 6px 2px 2px; background: color-mix(in srgb, var(--sahne-tezgah-koyu) 80%, black); }
  .masa-a .konuk { position: absolute; left: 14px; top: 2px; font-style: normal; font-size: 24px; line-height: 1; animation: konuk 3.6s ease-in-out infinite; }
  .ma2 .konuk { animation-delay: -1.8s; }

  .saat { position: absolute; right: 14px; top: 8px; z-index: 2; width: 28px; height: 28px; border-radius: 50%; background: var(--kart); border: 3px solid var(--sahne-tezgah-koyu); box-shadow: 0 2px 0 rgb(0 0 0 / 0.12); }
  .ibre { position: absolute; left: 50%; bottom: 50%; width: 2px; border-radius: 2px; background: var(--yazi); transform-origin: 50% 100%; }
  .ibre.ak { height: 9px; animation: don 24s linear infinite; }
  .ibre.yel { height: 6px; animation: don 288s linear infinite; }

  /* Raf: sağ üstte, ana oyun alanını kapatmaz */
  .raf-ust { position: absolute; right: 8px; top: 46px; z-index: 2; width: 132px; height: 40px; }
  .raf-ust .tahta { position: absolute; left: 0; right: 0; bottom: 0; height: 7px; border-radius: 3px; background: var(--sahne-tezgah-koyu); box-shadow: 0 3px 0 rgb(0 0 0 / 0.14); }
  .r-bitki { position: absolute; left: 2px; bottom: 5px; font-size: 24px; line-height: 1; transform-origin: 50% 100%; animation: sallan 5s ease-in-out infinite; }
  .r-tabaklar { position: absolute; left: 34px; bottom: 7px; width: 26px; height: 16px; }
  .r-tabaklar i { position: absolute; left: 0; right: 0; height: 5px; border-radius: 50%; background: var(--sahne-tabak); box-shadow: 0 2px 0 var(--sahne-tabak-koyu); }
  .r-tabaklar i:nth-child(1) { bottom: 0; } .r-tabaklar i:nth-child(2) { bottom: 4px; } .r-tabaklar i:nth-child(3) { bottom: 8px; }
  .r-kavanoz { position: absolute; left: 70px; bottom: 7px; width: 18px; height: 22px; border-radius: 4px 4px 7px 7px; background: color-mix(in srgb, var(--sahne-tabak) 35%, white); border: 2px solid color-mix(in srgb, var(--sahne-tabak) 50%, white); }
  .r-kavanoz i { position: absolute; left: 1px; right: 1px; bottom: 1px; height: 55%; border-radius: 2px 2px 5px 5px; background: var(--vurgu); }
  .r-kavanoz::before { content: ""; position: absolute; left: 1px; right: 1px; top: -6px; height: 5px; border-radius: 3px; background: var(--renk-ana); }
  .r-sus { position: absolute; right: 2px; bottom: 7px; font-size: 22px; line-height: 1; }

  /* Lobi şefi ve karatahtası: müşterilerin duracağı yerde; yazılar karatahtada krem tebeşir */
  .sef { position: absolute; left: 14px; bottom: 6px; z-index: 5; display: flex; align-items: flex-end; gap: 10px; }
  .sef-kisi { flex: none; }
  .karatahta { display: flex; flex-direction: column; gap: 2px; width: 150px; margin-bottom: 12px; padding: 5px 9px 6px; border-radius: 8px; border: 4px solid var(--sahne-tezgah-koyu); background: radial-gradient(ellipse at 30% 20%, color-mix(in srgb, var(--ust-yazi) 8%, var(--renk-koyu)), var(--renk-koyu)); box-shadow: 0 4px 0 color-mix(in srgb, var(--sahne-tezgah-koyu) 70%, black), inset 0 0 0 1px color-mix(in srgb, var(--ust-yazi) 10%, transparent); color: var(--ust-yazi); line-height: 1.2; transform: rotate(-1deg); }
  .sef-ad { overflow: hidden; font-size: 14px; font-weight: 900; text-overflow: ellipsis; white-space: nowrap; }
  .sef-seviye { overflow: hidden; font-size: 11px; font-weight: 800; text-overflow: ellipsis; white-space: nowrap; color: var(--renk-logo); }
  .sef-seviye i { font-style: normal; opacity: 0.75; }
  .sef-cubuk { display: block; height: 5px; margin: 1px 0; overflow: hidden; border-radius: 3px; background: color-mix(in srgb, var(--ust-yazi) 18%, transparent); }
  .sef-cubuk i { display: block; height: 100%; border-radius: 3px; background: var(--renk-logo); transform-origin: left center; }
  .karatahta small { overflow: hidden; font-size: 11px; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; opacity: 0.9; }
  .karatahta .sef-yeni { color: color-mix(in srgb, var(--ust-yazi) 80%, var(--renk-logo)); }

  /* Müşteriler + fişleri: fiş kişinin başının üstünde asılı, fişteki portre aynı kişi */
  .musteriler { position: absolute; left: 8px; right: 8px; bottom: 6px; z-index: 5; display: flex; align-items: flex-end; gap: 6px; }
  .kolon { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: none; transition: opacity 0.25s, transform 0.25s; }
  .kolon.coklu:not(.hedef) { opacity: 0.88; }
  .kolon.hedef .kisi { transform: scale(1.08); transform-origin: 50% 100%; }
  .kisi { position: relative; height: 62px; margin-bottom: -2px; transition: transform 0.25s; }
  .kisi :global(.kr) { margin: 0 auto; }
  /* Müşteri duvardan ayrılsın: başın arkasında yumuşak ışık, tezgâha yaslandığı yerde gölge (yalnızca görünüm, kutu aynı) */
  .kisi::before { content: ""; position: absolute; left: 50%; top: -10px; bottom: -6px; z-index: -1; width: 104px; margin-left: -52px; background: radial-gradient(ellipse 34% 36% at 60% 50%, color-mix(in srgb, var(--renk-koyu) 13%, transparent), transparent), radial-gradient(ellipse 48% 42% at 46% 30%, color-mix(in srgb, var(--ust-yazi) 80%, transparent), transparent), radial-gradient(ellipse 42% 16% at 50% 94%, color-mix(in srgb, var(--renk-koyu) 26%, transparent), transparent); pointer-events: none; }
  /* Servis tepkisi (tek seferlik, yalnızca görünüm): tabağı alan müşteri hafifçe öne esner ve yaylanır; PERFECT nane, HARİKA
     karamel bir halka yayar. Karakterin kendi sevinç / kalp / Yummy tepkisi aynen kalır. Yanlış tabakta tabağın gittiği müşteri
     kısaca geri çekilir (mutlu görünmez). scale / translate / rotate ayrı özellikler: hedefin transform'u (1.08) bozulmaz */
  .kisi.memnun { transform-origin: 50% 100%; animation: memnun 0.55s cubic-bezier(0.3, 1.3, 0.5, 1) both; }
  .kisi.memnun.muk { animation-name: memnun-guclu; animation-duration: 0.65s; }
  .kisi.harika::after, .kisi.muk::after { content: ""; position: absolute; left: 50%; top: 20px; z-index: -1; width: 64px; height: 64px; margin: -32px 0 0 -32px; border-radius: 50%; border: 3px solid var(--renk-logo); opacity: 0; pointer-events: none; animation: tepki-halka 0.6s ease-out both; }
  .kisi.muk::after { border-color: var(--basari); animation-duration: 0.7s; animation-name: tepki-halka-buyuk; }
  .kisi.itiraz { transform-origin: 50% 100%; animation: itiraz 0.42s ease-in-out; }
  .dusunce { position: absolute; right: -6px; top: -2px; font-size: 16px; animation: balon 1.1s ease-in-out infinite; }
  .fis { position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 96px; max-width: 120px; padding: 11px 6px 6px; border-radius: 6px 6px 14px 14px; background: var(--kart); border: 1px solid var(--kenar); box-shadow: 0 4px 0 var(--kenar); font-size: 12px; text-align: center; }
  .fis::after { content: ""; position: absolute; left: 50%; bottom: -8px; width: 12px; height: 12px; margin-left: -6px; background: var(--kart); border-right: 1px solid var(--kenar); border-bottom: 1px solid var(--kenar); transform: rotate(45deg); z-index: -1; }
  .kolon:nth-child(odd) .fis { transform: rotate(-2deg); }
  .kolon:nth-child(even) .fis { transform: rotate(1.5deg); }
  .fis.hedef { border-color: var(--renk-ana); box-shadow: 0 4px 0 var(--renk-ana); }
  .fis.hedef::after { border-color: var(--renk-ana); }
  .fis.ozel { border-color: var(--renk-logo); }
  .igne { position: absolute; top: -6px; left: 50%; width: 12px; height: 12px; margin-left: -6px; border-radius: 50%; background: var(--vurgu); box-shadow: 0 2px 0 rgb(0 0 0 / 0.2); }
  .baslik { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 3px 5px; width: 100%; line-height: 1.15; }
  .sabir { width: 100%; height: 6px; overflow: hidden; border-radius: 3px; background: var(--kenar); }
  .sabir i { display: block; width: 100%; height: 100%; border-radius: 3px; background: var(--basari); transform-origin: left center; }
  .fis.orta .sabir i { background: var(--renk-logo); }
  .fis.kotu .sabir i { background: var(--vurgu); }
  .fis.kotu { animation: tedirgin 0.5s ease-in-out infinite; }
  .tip-ad { margin-bottom: -2px; color: var(--renk-ana); font-size: 11px; font-weight: 800; }
  .fis-ust { font-size: 15px; font-weight: 900; white-space: nowrap; }
  /* Malzemeler: okunur boyut, en fazla iki satır (uzun kombinasyon kesilir, mini çizimde hepsi görünür) */
  /* Malzeme adları tek satır (tamamı hemen altındaki tarif şeridinde ikon olarak var) */
  .fis-ek { width: 100%; overflow: hidden; font-size: 12px; font-weight: 700; color: var(--yazi-soluk); line-height: 1.25; text-overflow: ellipsis; white-space: nowrap; }
  /* Kalınlık rozeti: ince / kalın dolu ve belirgin, normal sakin çerçeve; tek bakışta ayrılır */
  .kalinlik { padding: 1px 6px; border-radius: 999px; font-size: 11px; font-weight: 900; letter-spacing: 0.4px; line-height: 1.35; white-space: nowrap; }
  .kalinlik.ince { background: var(--renk-koyu); color: var(--ust-yazi); box-shadow: 0 2px 0 color-mix(in srgb, var(--renk-koyu) 55%, var(--renk-ana)); }
  .kalinlik.kalin { background: var(--renk-ana); color: var(--renk-ana-yazi); box-shadow: 0 2px 0 var(--renk-ana-koyu); }
  .kalinlik.normal { border: 1.5px dashed var(--kenar); color: var(--yazi-soluk); }
  :root[data-tema="gece"] .kalinlik.ince { background: var(--ust-yazi); color: var(--renk-koyu); }
  .mini { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: center; gap: 3px 1px; width: 100%; padding: 3px 2px; border-radius: 8px; background: color-mix(in srgb, var(--kenar) 35%, transparent); }
  .satir { position: relative; display: grid; place-items: end center; height: 16px; transition: opacity 0.2s, transform 0.2s; }
  .satir.bitti { opacity: 0.45; }
  .satir.siradaki { animation: parla-s 0.8s ease-in-out infinite; }
  .satir em { position: absolute; right: -3px; top: -6px; font-style: normal; font-size: 11px; font-weight: 900; color: var(--basari); }
  /* Mini krep yan profili: ince 4 px düz ve açık, normal 9 px, kalın 15 px kabarık; kalınlık rozetiyle aynı bilgi */
  .m-krep { display: block; width: 17px; height: 8px; border-radius: 4px; background: var(--krep-orta); box-shadow: inset 0 -3px 0 var(--krep-iyi); }
  .m-krep.ince { width: 19px; height: 3px; border-radius: 2px; background: var(--krep-az); box-shadow: inset 0 -1px 0 var(--krep-orta); }
  .m-krep.kalin { width: 15px; height: 14px; border-radius: 6px; box-shadow: inset 0 -5px 0 var(--krep-iyi), inset 0 2px 0 color-mix(in srgb, var(--krep-az) 60%, transparent); }
  .m-ek { font-size: 14px; line-height: 16px; }

  /* Tezgâhın ön kenarı: müşterilerin belden aşağısını örter */
  .tezgah-kenar { position: absolute; left: 0; right: 0; bottom: 0; z-index: 6; height: 14px; background: linear-gradient(180deg, color-mix(in srgb, var(--ust-yazi) 55%, var(--sahne-tezgah)) 0 3px, var(--sahne-tezgah) 3px 5px, var(--sahne-tezgah-koyu) 5px); box-shadow: 0 5px 0 rgb(0 0 0 / 0.12); }
  .yogun { position: absolute; right: 50px; top: 10px; z-index: 6; padding: 3px 10px; border-radius: 999px; background: var(--vurgu); color: var(--renk-ana-yazi); font-size: 12px; font-weight: 900; animation: parla-s 0.8s ease-in-out infinite; }

  /* Tezgâh */
  .tezgah { position: relative; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; width: calc(100% + 24px); margin: 0 -12px; padding-bottom: 80px; background: linear-gradient(180deg, var(--sahne-tezgah) 0%, var(--sahne-tezgah-koyu) 100%); }
  .tezgah.cift-sira { padding-bottom: 146px; }
  /* Tezgâh yüzeyi: servis kenarının altında gölge, kapların durduğu arka pervaz, ahşap derzler; boyut ve konumlar aynı */
  .tezgah { --alt: 80px; background-image: linear-gradient(180deg, color-mix(in srgb, var(--renk-koyu) 16%, transparent) 0, transparent 24px), radial-gradient(ellipse 62% 40% at 50% 42%, color-mix(in srgb, var(--ust-yazi) 24%, transparent), transparent), linear-gradient(90deg, color-mix(in srgb, var(--renk-koyu) 8%, transparent), transparent 18% 82%, color-mix(in srgb, var(--renk-koyu) 8%, transparent)), linear-gradient(180deg, transparent 48px, color-mix(in srgb, var(--ust-yazi) 22%, transparent) 48px 62px, color-mix(in srgb, var(--sahne-tezgah-koyu) 70%, transparent) 62px 65px, color-mix(in srgb, var(--renk-koyu) 10%, transparent) 65px, transparent 76px), repeating-linear-gradient(90deg, rgb(255 255 255 / 0.07) 0 2px, transparent 2px 38px), linear-gradient(180deg, var(--sahne-tezgah) 0%, var(--sahne-tezgah-koyu) 100%); }
  .tezgah.cift-sira { --alt: 146px; }
  /* Tezgâhın ön yüzü: malzeme çubuğu / OYNA bunun önünde durur; üstte ışık alan dudak, panel derzleri */
  .tezgah::before { content: ""; position: absolute; left: 0; right: 0; bottom: calc(-8px - env(safe-area-inset-bottom)); z-index: 0; height: calc(80px + env(safe-area-inset-bottom)); background: linear-gradient(180deg, color-mix(in srgb, var(--ust-yazi) 50%, var(--sahne-tezgah)) 0 3px, var(--sahne-tezgah-koyu) 3px 6px, transparent 6px), repeating-linear-gradient(90deg, transparent 0 64px, color-mix(in srgb, var(--renk-koyu) 10%, transparent) 64px 66px), linear-gradient(180deg, color-mix(in srgb, var(--sahne-tezgah-koyu) 88%, var(--renk-koyu)), color-mix(in srgb, var(--sahne-tezgah-koyu) 72%, var(--renk-koyu))); box-shadow: 0 -5px 10px -6px color-mix(in srgb, var(--renk-koyu) 30%, transparent); pointer-events: none; }
  .tavalar { position: relative; z-index: 6; display: flex; justify-content: center; gap: 6px; margin-top: 40px; }
  .ogretici-konum { position: absolute; inset-inline: 12px; top: 68px; z-index: 13; display: grid; justify-items: center; pointer-events: none; }
  .ogretici-vurgusu, .tabak.ogretici-vurgusu .plaka { outline: 3px solid var(--renk-logo); outline-offset: 3px; }
  .tabak.ogretici-vurgusu { outline: none; }
  .fis.ogretici-vurgusu { outline-offset: -1px; }
  /* Ocak: tavaların arkasında sıcak ışık (oyunda biraz güçlenir, yavaşça nefes alır) ve tezgâha düşen yumuşak gölge */
  .tavalar::before { content: ""; position: absolute; inset: 0 -12px; z-index: -1; background: radial-gradient(ellipse 50% 40% at 50% 62%, color-mix(in srgb, var(--renk-logo) 42%, transparent), transparent); opacity: 0.5; transition: opacity 0.4s; pointer-events: none; }
  .tavalar.cift::before { background: radial-gradient(ellipse 27% 42% at 25% 62%, color-mix(in srgb, var(--renk-logo) 42%, transparent), transparent), radial-gradient(ellipse 27% 42% at 75% 62%, color-mix(in srgb, var(--renk-logo) 42%, transparent), transparent); }
  :global(body[data-oyunda]) .tavalar::before { opacity: 0.9; animation: ocak 3.6s ease-in-out infinite; }
  .tavalar::after { content: ""; position: absolute; inset: 0; z-index: -1; background: radial-gradient(ellipse 54% 10% at 50% 91%, color-mix(in srgb, var(--renk-koyu) 24%, transparent), transparent); pointer-events: none; }
  .tavalar.cift::after { background: radial-gradient(ellipse 27% 11% at 24.5% 91%, color-mix(in srgb, var(--renk-koyu) 24%, transparent), transparent), radial-gradient(ellipse 27% 11% at 75.5% 91%, color-mix(in srgb, var(--renk-koyu) 24%, transparent), transparent); }

  /* Tezgâhın arka sırası: malzeme kapları, kaşıklık, peçete */
  .arka-sira { position: absolute; left: 10px; right: 10px; top: 14px; z-index: 2; display: flex; align-items: flex-end; justify-content: space-between; gap: 6px; height: 46px; pointer-events: none; }
  .kaplar { flex: 1; display: flex; justify-content: center; align-items: flex-end; gap: 4px; }
  .kap, .un { position: relative; flex: none; width: 30px; height: 38px; border-radius: 5px 5px 10px 10px; background: color-mix(in srgb, var(--sahne-tabak) 30%, white); border: 2px solid color-mix(in srgb, var(--sahne-tabak) 50%, white); box-shadow: 0 3px 0 rgb(0 0 0 / 0.12); }
  .kap .kapak, .un::before { content: ""; position: absolute; left: 2px; right: 2px; top: -8px; height: 8px; border-radius: 4px; background: var(--renk-ana); }
  .kap .kapak { display: block; background: var(--c, var(--renk-ana)); }
  .kap .dolgu { position: absolute; left: 2px; right: 2px; bottom: 2px; height: 58%; border-radius: 3px 3px 7px 7px; background: var(--c); opacity: 0.85; }
  .kap b { position: absolute; left: 0; right: 0; bottom: 6px; z-index: 1; font-size: 15px; line-height: 1; text-align: center; font-weight: 400; }
  .kap.parla { animation: kap-sal 0.7s ease-in-out infinite; }
  .un { background: color-mix(in srgb, var(--kart) 85%, white); border-color: var(--kenar); }
  .un::before { background: var(--sahne-tezgah-koyu); }
  .un i { position: absolute; left: 2px; right: 2px; bottom: 2px; height: 50%; border-radius: 3px 3px 7px 7px; background: var(--zemin); }
  .un b { position: absolute; left: 0; right: 0; top: 12px; text-align: center; font-size: 9px; font-weight: 900; color: var(--yazi-soluk); }
  .kasiklik { position: relative; flex: none; width: 30px; height: 44px; }
  .kasiklik .bardak { position: absolute; left: 3px; right: 3px; bottom: 0; height: 22px; border-radius: 3px 3px 8px 8px; background: var(--renk-logo); box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.12); }
  .kasiklik em { position: absolute; bottom: 14px; font-style: normal; font-size: 20px; line-height: 1; }
  .kasiklik .k1 { left: 0; transform: rotate(-14deg); } .kasiklik .k2 { right: 0; transform: rotate(12deg); }
  .pecete { position: relative; flex: none; width: 30px; height: 30px; border-radius: 4px; background: var(--vurgu); box-shadow: 0 3px 0 rgb(0 0 0 / 0.14); }
  .pecete i { position: absolute; left: 5px; right: 5px; top: -7px; height: 12px; border-radius: 2px; background: white; transform: rotate(-6deg); border: 1px solid var(--kenar); }
  .pecete i + i { transform: rotate(8deg); top: -9px; }

  /* Tabak yığını (sol) ve çöp kutusu (sağ): tezgâhın alt köşeleri */
  .tabak-yigini { position: absolute; left: 10px; bottom: calc(var(--alt) + 8px); z-index: 3; width: 38px; height: 30px; pointer-events: none; }
  .tabak-yigini i { position: absolute; left: 0; right: 0; height: 9px; border-radius: 50%; background: var(--sahne-tabak); box-shadow: 0 3px 0 var(--sahne-tabak-koyu); }
  .tabak-yigini i:nth-child(1) { bottom: 0; } .tabak-yigini i:nth-child(2) { bottom: 7px; } .tabak-yigini i:nth-child(3) { bottom: 14px; }
  .cop { position: absolute; right: 8px; bottom: calc(var(--alt) + 2px); z-index: 7; width: 46px; height: 58px; padding: 0; border: 0; background: none; touch-action: none; -webkit-tap-highlight-color: transparent; }
  .cop-govde { position: absolute; left: 4px; right: 4px; bottom: 0; height: 40px; border-radius: 3px 3px 9px 9px; background: repeating-linear-gradient(90deg, var(--sahne-tava) 0 6px, var(--sahne-tava-koyu) 6px 8px); clip-path: polygon(0 0, 100% 0, 88% 100%, 12% 100%); box-shadow: inset 0 -5px 0 rgb(0 0 0 / 0.18); }
  .cop-kapak { position: absolute; left: 0; right: 0; top: 10px; z-index: 1; height: 8px; border-radius: 4px; background: var(--sahne-tava-koyu); box-shadow: 0 3px 0 rgb(0 0 0 / 0.18); transform-origin: 0 100%; transition: transform 0.18s; }
  .cop.acik .cop-kapak { transform: rotate(-24deg) translateY(-2px); }
  .cop:active { transform: scale(0.94); }
  .cop.parla { animation: kap-sal 0.7s ease-in-out infinite; }
  .cop.parla .cop-govde { filter: drop-shadow(0 0 6px var(--vurgu)); }

  .tabak { position: relative; z-index: 4; width: 290px; height: 150px; flex: none; animation: tabak-bob 2.8s ease-in-out infinite; }
  .tabak.ucuyor { z-index: 9; }
  .tabak.hazir .plaka { animation: plaka-parla 0.8s ease-in-out infinite; }
  .tabak.hazir::before { content: "▼"; position: absolute; left: 50%; top: -6px; z-index: 6; margin-left: -10px; color: var(--basari); font-size: 20px; text-shadow: 0 2px 0 var(--kart); animation: zipla-o 0.6s ease-in-out infinite; }
  /* Tabak tava ile aynı eğimde (genişlik/yükseklik ≈ 2,8) bir elips; krep onun üstünde, iç çapına yakın boyutta durur */
  .kule { position: absolute; left: 0; right: 0; bottom: 20px; height: 0; }
  /* Temas gölgesi: yığının hemen altında, ortada en koyu; filtre yok, yalnızca radyal degrade (kule konumu aynı) */
  .kule.dolu::before { content: ""; position: absolute; left: 50%; bottom: calc(var(--kh) * -0.12); z-index: 0; width: calc(var(--kw) * 1.04); height: calc(var(--kh) * 0.62); margin-left: calc(var(--kw) * -0.52); border-radius: 50%; background: radial-gradient(ellipse at 50% 50%, color-mix(in srgb, var(--renk-koyu) 34%, transparent) 0 40%, color-mix(in srgb, var(--renk-koyu) 12%, transparent) 62%, transparent 72%); pointer-events: none; }
  /* Tabaktaki krep, tavadaki krebin (Faz 4B) devamı: kızarmış kenar, altında --d (sahne.json kalınlığı) kadar gölgeli yan,
     üstte ince ışık dudağı. Kutu boyutu ve konumu (iniş noktası) aynı; katmanlar 2 px sağa / sola kayarak yığın gibi durur. */
  .t-krep { --m: var(--krep-orta); --k: var(--krep-iyi); --kiz: color-mix(in srgb, var(--krep-iyi) 70%, var(--krep-fazla)); --yr: color-mix(in srgb, var(--krep-yanik) 30%, var(--k)); position: absolute; left: 50%; width: var(--kw); height: var(--kh); margin-left: calc(var(--kw) / -2); border-radius: 50%; translate: var(--kay, 0) 0; background: radial-gradient(ellipse at 50% 42%, var(--m) 0 46%, var(--k) 80%, var(--kiz) 100%); box-shadow: inset 0 2px 1px color-mix(in srgb, var(--ust-yazi) 35%, transparent), inset 0 -2px 3px color-mix(in srgb, var(--kiz) 70%, transparent); }
  /* Yan bant: yalnızca alttaki --d kadarı görünür; degrade alttan başlar: ince kızarmış dikiş, üstünde açık altın kenar */
  .t-krep::before { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: 50%; transform: translateY(var(--d)); background: linear-gradient(0deg, color-mix(in srgb, var(--kiz) 80%, var(--krep-yanik)) 0, var(--kiz) 2px, var(--k) 4px, color-mix(in srgb, var(--m) 60%, var(--k)) calc(var(--d) + 2px), var(--m) calc(var(--d) + 6px)); }
  .t-krep.yeni, .t-ek.yeni { animation: plop 0.34s cubic-bezier(0.3, 0, 0.4, 1); }
  .t-krep .parlak { position: absolute; left: 14%; right: 14%; top: 8%; height: 30%; border-radius: 50%; background: linear-gradient(180deg, rgb(255 255 255 / 0.4), transparent); }
  .t-krep.cig { --m: var(--krep-cig); --k: color-mix(in srgb, var(--krep-az) 45%, var(--krep-cig)); --kiz: color-mix(in srgb, var(--krep-az) 35%, var(--krep-cig)); }
  .t-krep.az { --m: var(--krep-az); --k: var(--krep-orta); }
  .t-krep.orta, .t-krep.iyi { --m: var(--krep-orta); --k: var(--krep-iyi); }
  .t-krep.fazla { --m: var(--krep-fazla); --k: var(--krep-yanik); --kiz: color-mix(in srgb, var(--krep-fazla) 75%, var(--krep-yanik)); }
  .t-krep.yanik { --m: var(--krep-yanik); --k: color-mix(in srgb, var(--krep-yanik) 80%, black); --kiz: color-mix(in srgb, var(--krep-fazla) 75%, var(--krep-yanik)); }
  .t-ek { position: absolute; left: 50%; width: 24px; margin-left: -12px; font-size: 20px; line-height: 1; text-align: center; text-shadow: 0 2px 0 color-mix(in srgb, var(--renk-koyu) 22%, transparent); }
  /* Ara dolgu: krepler arasından sağ / sol kenarda dışarı taşar (yalnızca konum; sıra ve sayı aynı) */
  .t-ek.ara { margin-left: calc(var(--kw) * 0.36 - 9px); font-size: 17px; }
  .t-ek.ara.sol { margin-left: calc(var(--kw) * -0.36 - 15px); }
  /* Tabak: yalnızca görünüm (ölçülmez). Kenar turkuaz, iç çukur kremle yumuşatılmış ve sığ; ince kenar ışığı. Krep odak noktası */
  .plaka { position: absolute; left: 20px; bottom: 9px; width: 250px; height: 88px; border-radius: 50%; background: radial-gradient(ellipse at 50% 46%, color-mix(in srgb, var(--sahne-tabak) 55%, var(--ust-yazi)) 0 52%, color-mix(in srgb, var(--sahne-tabak) 80%, var(--ust-yazi)) 66%, var(--sahne-tabak) 70%, color-mix(in srgb, var(--sahne-tabak) 70%, var(--ust-yazi)) 74%, var(--sahne-tabak) 80%); box-shadow: inset 0 -6px 0 color-mix(in srgb, var(--sahne-tabak-koyu) 55%, transparent), inset 0 3px 2px color-mix(in srgb, var(--ust-yazi) 60%, transparent), 0 7px 0 var(--sahne-tabak-koyu); }
  /* Tabağın tezgâha düşen yumuşak gölgesi (plakanın altında; ölçülmez, tıklanmaz) */
  .plaka-golge { position: absolute; left: 6px; bottom: -6px; width: 278px; height: 58px; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--renk-koyu) 22%, transparent), transparent); pointer-events: none; }
  .dusen { position: absolute; left: 50%; bottom: 60px; z-index: 3; margin-left: -12px; font-size: 24px; pointer-events: none; animation: dus 0.4s cubic-bezier(0.5, 0, 1, 0.6) forwards; }
  /* Ödül parası: müşterinin önündeki tabaktan üst bardaki kasaya kısa bir yay çizerek uçar (yalnızca transform / opacity) */
  .coin { position: absolute; z-index: 30; width: 22px; height: 22px; margin: -11px 0 0 -11px; font-size: 20px; line-height: 22px; text-align: center; pointer-events: none; animation: para-uc 0.62s cubic-bezier(0.5, 0, 0.75, 0.6) backwards; }

  /* Başarı damgası: teslimin yapıldığı tabağın üstünde, kısa ve dokunsal; büyük bir pano değil */
  .mesaj { position: absolute; left: 50%; top: 18px; z-index: 80; padding: 4px 16px 6px; border-radius: 16px; border: 3px solid var(--renk-ana); background: var(--kart); box-shadow: 0 4px 0 var(--renk-ana); text-align: center; white-space: nowrap; pointer-events: none; transform: translateX(-50%) rotate(-4deg); animation: damga 1.5s ease-out forwards; }
  .mesaj .ana { font-size: 28px; font-weight: 900; line-height: 1.1; color: var(--renk-ana); letter-spacing: 0.5px; }
  .mesaj.perfect { border-color: var(--basari); box-shadow: 0 4px 0 var(--basari); } .mesaj.perfect .ana { color: var(--basari); font-size: 32px; }
  .mesaj.olmadi { border-color: var(--vurgu); box-shadow: 0 4px 0 var(--vurgu); transform: translateX(-50%) rotate(2deg); } .mesaj.olmadi .ana { color: var(--vurgu); font-size: 24px; }
  .mesaj .alt { font-size: 13px; font-weight: 700; }

  .gitti { position: absolute; left: 50%; top: 40%; z-index: 19; padding: 6px 14px; border-radius: 999px; background: var(--kart); border: 2px solid var(--vurgu); color: var(--vurgu); font-size: 14px; font-weight: 800; pointer-events: none; animation: patla 0.35s ease-out forwards; transform: translateX(-50%); }

  /* Seviye atlama: oyunu durdurmaz (pointer-events yok), kendiliğinden kaybolur */
  /* Seviye şeridi: tezgâhın üst kenarında, kompakt karamel kurdele; başarı damgasından 0,5 sn sonra girer */
  .lvl { position: absolute; left: 50%; top: 2px; z-index: 12; display: flex; flex-direction: column; align-items: center; gap: 2px; width: max-content; max-width: 94%; padding: 5px 16px 6px; border-radius: 16px; background: linear-gradient(180deg, color-mix(in srgb, var(--renk-ana) 94%, var(--ust-yazi)), var(--renk-ana) 60%); box-shadow: 0 4px 0 var(--renk-ana-koyu); color: var(--renk-ana-yazi); text-align: center; pointer-events: none; transform: translateX(-50%); animation: serit 1.8s ease-out 0.5s both; }
  .lvl.kilometre { border: 2px solid var(--renk-logo); animation-duration: 2.8s; }
  .lvl-ana { font-size: 19px; font-weight: 900; letter-spacing: 1px; }
  .lvl-baslik { font-size: 14px; font-weight: 900; line-height: 1.2; }
  .lvl-alt { font-size: 12px; font-weight: 700; }
  .acilan { display: flex; flex-wrap: wrap; justify-content: center; gap: 3px 6px; margin-top: 2px; font-size: 12px; font-weight: 800; }
  .acilan span { padding: 1px 8px; border-radius: 999px; background: var(--kart); color: var(--yazi); }

  .alt-bar { position: absolute; left: 12px; right: 12px; bottom: calc(10px + env(safe-area-inset-bottom)); z-index: 10; display: flex; gap: 8px; }
  .malzemeler, .eylemler { display: contents; }
  .alt-bar.cift-sira { flex-direction: column; gap: 6px; }
  .alt-bar.cift-sira .malzemeler, .alt-bar.cift-sira .eylemler { display: flex; gap: 6px; }
  .alt-bar.cift-sira .malzemeler .dugme { min-height: 54px; min-width: 0; }
  .alt-bar.cift-sira .malzemeler .dugme span { font-size: 22px; }
  .alt-bar.cift-sira .malzemeler .dugme small { max-width: 100%; overflow: hidden; font-size: 10px; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
  /* Malzeme tepsisi: tezgâhın ön yüzüne gömülü, içi gölgeli sığ çekmece; yalnızca görünüm (düğme kutuları aynı) */
  .alt-bar.tepsi::before { content: ""; position: absolute; inset: -6px; z-index: -1; border-radius: 22px; background: linear-gradient(180deg, color-mix(in srgb, var(--sahne-tezgah-koyu) 62%, var(--renk-koyu)), color-mix(in srgb, var(--sahne-tezgah-koyu) 80%, var(--renk-koyu))); box-shadow: inset 0 3px 5px color-mix(in srgb, var(--renk-koyu) 40%, transparent), 0 1px 0 color-mix(in srgb, var(--ust-yazi) 35%, transparent); pointer-events: none; }
  /* Malzeme düğmesi: tuş kapağı gibi; üstte ince ışık, altta kalın kenar ve kısa gölge. Basınca kenarına iner */
  .dugme { position: relative; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 64px; padding: 4px 2px; border: 2px solid var(--kenar); border-radius: 16px; background: linear-gradient(180deg, color-mix(in srgb, var(--kart) 88%, var(--ust-yazi)), var(--kart) 60%); box-shadow: inset 0 2px 0 color-mix(in srgb, var(--ust-yazi) 30%, transparent), 0 4px 0 color-mix(in srgb, var(--kenar) 55%, var(--sahne-tezgah-koyu)), 0 7px 8px -5px color-mix(in srgb, var(--renk-koyu) 45%, transparent); touch-action: none; -webkit-tap-highlight-color: transparent; }
  .dugme:focus-visible { outline: 3px solid var(--renk-logo); outline-offset: 2px; }
  .dugme span { font-size: 26px; line-height: 1; text-shadow: 0 2px 0 color-mix(in srgb, var(--renk-koyu) 16%, transparent); transition: transform 0.15s; }
  .dugme small { max-width: 100%; margin-top: 1px; overflow: hidden; color: var(--yazi-soluk); font-size: 11px; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
  .dugme.uyari { border-color: var(--vurgu); }
  .tabak.yanlis .plaka { filter: saturate(0.4); }
  .tabak.yanlis::after { content: "✖"; position: absolute; right: 24px; top: 6px; z-index: 6; color: var(--vurgu); font-size: 26px; font-weight: 900; }
  .dugme.kucuk { flex: 0.8; min-height: 56px; align-self: center; }
  /* Sıradaki malzeme (siparişin istediği): karamel kenar ve ılık zemin, ikon biraz büyür; çevresinde sakin bir halka nefes alır */
  .dugme.parlak { border-color: var(--renk-ana); background: linear-gradient(180deg, color-mix(in srgb, var(--renk-ana) 18%, var(--kart)), color-mix(in srgb, var(--renk-ana) 8%, var(--kart)) 60%); box-shadow: inset 0 2px 0 color-mix(in srgb, var(--ust-yazi) 30%, transparent), 0 4px 0 var(--renk-ana-koyu), 0 7px 10px -5px color-mix(in srgb, var(--renk-ana) 55%, transparent); }
  .dugme.parlak span { transform: scale(1.12); }
  .dugme.parlak small { color: var(--renk-ana); }
  .dugme.parlak::after { content: ""; position: absolute; inset: -5px; border-radius: 20px; border: 2px solid color-mix(in srgb, var(--renk-ana) 55%, transparent); opacity: 0.25; pointer-events: none; animation: secili 1.2s ease-in-out infinite; }
  .dugme:active { transform: translateY(4px) scale(0.97); box-shadow: inset 0 2px 4px color-mix(in srgb, var(--renk-koyu) 22%, transparent); }

  @keyframes patla { 0% { transform: translateX(-50%) scale(0.5); opacity: 0; } 60% { transform: translateX(-50%) scale(1.12); opacity: 1; } 100% { transform: translateX(-50%) scale(1); } }
  @keyframes serit { 0% { transform: translateX(-50%) translateY(-10px) scale(0.85); opacity: 0; } 12% { transform: translateX(-50%) scale(1.06); opacity: 1; } 20% { transform: translateX(-50%) scale(1); } 85% { transform: translateX(-50%) scale(1); opacity: 1; } 100% { transform: translateX(-50%) translateY(-6px) scale(1); opacity: 0; } }
  @keyframes damga { 0% { transform: translateX(-50%) rotate(-4deg) scale(1.7); opacity: 0; } 14% { transform: translateX(-50%) rotate(-4deg) scale(0.92); opacity: 1; } 22% { transform: translateX(-50%) rotate(-4deg) scale(1.05); } 30% { transform: translateX(-50%) rotate(-4deg) scale(1); } 80% { transform: translateX(-50%) rotate(-4deg) scale(1); opacity: 1; } 100% { transform: translateX(-50%) rotate(-4deg) translateY(-10px); opacity: 0; } }
  @keyframes kazanc { 0% { transform: translateX(10px) scale(0.6); opacity: 0; } 20% { transform: translateX(0) scale(1.15); opacity: 1; } 32% { transform: scale(1); } 80% { opacity: 1; } 100% { transform: translateY(-8px); opacity: 0; } }
  @keyframes solma { 0% { opacity: 0; } 12% { opacity: 1; } 85% { opacity: 1; } 100% { opacity: 0; } }
  @keyframes secili { 50% { opacity: 1; } }
  @keyframes parla-s { 50% { transform: scale(1.12); } }
  @keyframes konuk { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(2px) rotate(3deg); } }
  @keyframes don { to { transform: rotate(360deg); } }
  @keyframes sallan { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
  @keyframes balon { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.18); } }
  @keyframes kap-sal { 0%, 100% { transform: translateY(0) rotate(0); } 30% { transform: translateY(-4px) rotate(-3deg); } 60% { transform: translateY(0) rotate(2deg); } }
  @keyframes ocak { 50% { opacity: 0.6; } }
  @keyframes memnun { 0% { scale: 1; translate: 0 0; } 35% { scale: 1.08 0.95; translate: 0 2px; } 65% { scale: 0.97 1.05; translate: 0 -3px; } 100% { scale: 1; translate: 0 0; } }
  @keyframes memnun-guclu { 0% { scale: 1; translate: 0 0; } 30% { scale: 1.12 0.92; translate: 0 3px; } 60% { scale: 0.95 1.08; translate: 0 -6px; } 82% { scale: 1.02 0.98; translate: 0 0; } 100% { scale: 1; translate: 0 0; } }
  @keyframes tepki-halka { 0% { transform: scale(0.45); opacity: 0.9; } 100% { transform: scale(1.25); opacity: 0; } }
  @keyframes tepki-halka-buyuk { 0% { transform: scale(0.45); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }
  @keyframes itiraz { 0%, 100% { translate: 0 0; rotate: 0deg; } 25% { translate: 3px 0; rotate: 4deg; } 55% { translate: -2px 0; rotate: -2deg; } 80% { rotate: 1deg; } }
  @keyframes tabak-bob { 0%, 100% { translate: 0 0; } 50% { translate: 0 -3px; } }
  @keyframes plaka-parla { 50% { box-shadow: inset 0 -6px 0 color-mix(in srgb, var(--sahne-tabak-koyu) 55%, transparent), inset 0 3px 2px color-mix(in srgb, var(--ust-yazi) 60%, transparent), 0 7px 0 var(--sahne-tabak-koyu), 0 0 0 6px color-mix(in srgb, var(--basari) 45%, transparent); } }
  @keyframes plop { 0% { transform: translateY(-20px) scale(1.04, 1.1); opacity: 0.6; } 55% { transform: translateY(1px) scale(1.08, 0.86); opacity: 1; } 80% { transform: scale(0.98, 1.05); } 100% { transform: none; } }
  @keyframes zipla-o { 50% { transform: translateY(6px); } }
  @keyframes tedirgin { 25% { translate: -1px 0; } 75% { translate: 1px 0; } }
  @keyframes kavanoz { 0%, 90%, 100% { transform: none; } 94% { transform: translateY(-3px) rotate(-4deg); } 97% { transform: rotate(3deg); } }
  @keyframes dus { 0% { transform: translateY(-130px) scale(0.8); opacity: 1; } 85% { opacity: 1; } 100% { transform: translateY(0) scale(1.1, 0.7); opacity: 0; } }
  @keyframes para-uc { 0% { transform: translate(0, 0) scale(0.5); opacity: 0; } 12% { transform: translate(0, -22px) scale(1.15); opacity: 1; } 100% { transform: translate(var(--tx), var(--ty)) scale(0.7); opacity: 0.9; } }

  /* Azaltılmış hareket (stil sayfasının sonunda: temel kuralları ezsin): uçan paralar hiç üretilmez (paraUcur), kazanç
     kasanın yanında yazar; damga / şerit / etiket yalnızca belirip söner */
  @media (prefers-reduced-motion: reduce) {
    .mesaj { animation: solma 1.5s linear forwards; }
    .lvl { animation: solma 1.8s linear 0.5s both; }
    .lvl.kilometre { animation-duration: 2.8s; }
    .kazanc-etiket { animation: solma 1.1s linear forwards; }
    :global(body[data-oyunda]) .tavalar::before { animation: none; }
    .dugme.parlak::after { animation: none; opacity: 1; }
    .kisi.memnun, .kisi.memnun.muk, .kisi.itiraz { animation: none; }
    .kisi.harika::after, .kisi.muk::after { display: none; }
  }
</style>
