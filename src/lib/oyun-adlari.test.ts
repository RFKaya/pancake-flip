import { describe, expect, test } from "bun:test";
import { diller, malzemeAdlari } from "./i18n";
import { acilisAdi, kilometreMetni, kilometreMetinleri, mekanikAdlari, musteriTipiAdlari } from "./oyun-adlari";
import { MALZEMELER, SEVIYE, TIPLER } from "./oyun/veri";

// @lat: [[testler#Veri adı çevirileri]]
describe("veri adı çevirileri: dört dil", () => {
  test("bugünkü her malzeme, müşteri tipi, mekanik ve kilometre taşı her dilde çevrili", () => {
    for (const d of diller) {
      for (const m of MALZEMELER) expect(malzemeAdlari[d][m.id]?.trim(), `malzeme ${m.id} (${d})`).toBeTruthy();
      for (const t of TIPLER) expect(musteriTipiAdlari[d][t.id]?.trim(), `müşteri ${t.id} (${d})`).toBeTruthy();
      for (const k of SEVIYE.mekanikler) expect(mekanikAdlari[d][k.id]?.trim(), `mekanik ${k.id} (${d})`).toBeTruthy();
      for (const k of SEVIYE.kilometreTaslari) {
        const metin = kilometreMetinleri[d][k.seviye];
        expect(metin?.baslik.trim() && metin.alt.trim(), `kilometre ${k.seviye} (${d})`).toBeTruthy();
      }
    }
  });

  test("Türkçe çeviriler JSON'daki adlarla aynı; veri değişirse çeviri de güncellenmeli", () => {
    for (const t of TIPLER) expect(musteriTipiAdlari.tr[t.id]).toBe(t.ad);
    for (const k of SEVIYE.mekanikler) expect(mekanikAdlari.tr[k.id]).toBe(k.ad);
    for (const k of SEVIYE.kilometreTaslari) expect(kilometreMetinleri.tr[k.seviye]).toEqual({ baslik: k.baslik, alt: k.alt });
  });

  test("açılış adı türe göre doğru tablodan gelir", () => {
    expect(acilisAdi({ tur: "musteri", id: "vip", ad: "VIP" }, "ar")).toBe(musteriTipiAdlari.ar.vip);
    expect(acilisAdi({ tur: "mekanik", id: "yogun-saat", ad: "Yoğun saat" }, "en")).toBe("Rush hour");
    expect(acilisAdi({ tur: "malzeme", id: "bal", ad: "Bal" }, "fa")).toBe(malzemeAdlari.fa.bal);
  });

  test("bilinmeyen kimlik ya da seviye çökmez, JSON'daki Türkçe metne düşer", () => {
    expect(acilisAdi({ tur: "malzeme", id: "yeni-malzeme", ad: "Yeni" }, "en")).toBe("Yeni");
    expect(kilometreMetni({ seviye: 7, baslik: "YENİ!", alt: "alt" }, "ar")).toEqual({ baslik: "YENİ!", alt: "alt" });
    expect(kilometreMetni({ seviye: 10, baslik: "x", alt: "y" }, "en").baslik).toBe("NEW CUSTOMERS!");
  });
});
