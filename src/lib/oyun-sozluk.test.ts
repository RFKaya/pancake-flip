import { describe, expect, test } from "bun:test";
import { diller, yon } from "./i18n";
import { kayitliDil, oyunSozlugu } from "./oyun-sozluk";

// @lat: [[testler#Oyun sözlüğü]]
describe("oyun sözlüğü: dört dil", () => {
  /** Nesneyi "yol: tür" satırlarına açar; işlevler "function" sayılır (anahtar kümesi ve türler karşılaştırılır) */
  function sekil(deger: unknown, yol = ""): string[] {
    if (typeof deger === "function") return [`${yol}: function`];
    if (deger !== null && typeof deger === "object") {
      return Object.entries(deger as Record<string, unknown>).flatMap(([k, v]) => sekil(v, yol ? `${yol}.${k}` : k));
    }
    return [`${yol}: ${typeof deger}`];
  }

  test("her dil Türkçe ile aynı anahtarlara ve türlere sahip", () => {
    const tr = sekil(oyunSozlugu("tr")).sort();
    for (const d of diller) expect(sekil(oyunSozlugu(d)).sort()).toEqual(tr);
  });

  test("hiçbir metin boş değil; işlevler örnek girdiyle dolu metin döner", () => {
    const bos: string[] = [];
    function gez(deger: unknown, yol: string) {
      if (typeof deger === "string") {
        if (deger.trim() === "") bos.push(yol);
      } else if (typeof deger === "function") {
        const sonuc = (deger as (...a: never[]) => unknown)(...(["abc", "abc", "abc"] as never[]));
        if (typeof sonuc !== "string" || sonuc.trim() === "") bos.push(yol);
      } else if (deger !== null && typeof deger === "object") {
        for (const [k, v] of Object.entries(deger)) gez(v, `${yol}.${k}`);
      }
    }
    for (const d of diller) gez(oyunSozlugu(d), d);
    expect(bos).toEqual([]);
  });

  test("işlevler değerleri metne yerleştirir", () => {
    for (const d of diller) {
      const m = oyunSozlugu(d);
      expect(m.profil.sefAdi("Ece")).toContain("Ece");
      expect(m.fisler.level(7)).toContain("7");
      expect(m.fisler.hata.gecersizKod("XYZ")).toContain("XYZ");
      expect(m.fisler.hata.gecersizKod("XYZ")).toContain("KRP-SSS-YXXXXXX");
    }
  });

  test("izin durumlarının hepsi her dilde çevrili", () => {
    for (const d of diller) {
      expect(Object.keys(oyunSozlugu(d).izinler.durum).sort()).toEqual(["denied", "granted", "prompt", "unknown", "unsupported"]);
    }
  });

  test("yazı yönü: yalnız Arapça ve Farsça sağdan sola", () => {
    expect(diller.map((d) => [d, yon(d)])).toEqual([["tr", "ltr"], ["en", "ltr"], ["ar", "rtl"], ["fa", "rtl"]]);
  });

  test("kayıtlı dil bozuk, boş ya da bilinmiyorsa Türkçe'ye düşer", () => {
    expect(kayitliDil("en")).toBe("en");
    expect(kayitliDil("ar")).toBe("ar");
    expect(kayitliDil("fa")).toBe("fa");
    expect(["", "de", "TR", "<script>", null, undefined].map((d) => kayitliDil(d))).toEqual(["tr", "tr", "tr", "tr", "tr", "tr"]);
    expect(oyunSozlugu("xx" as never).nav.oyna).toBe("Oyna");
  });
});
