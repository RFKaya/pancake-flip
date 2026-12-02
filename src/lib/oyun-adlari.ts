// Oyun verisindeki adların çevirileri (kimlik → ad). Adlar JSON'da Türkçe durur (src/lib/veri/*.json); oyuncuya gösterilirken
// buradan seçili dile çevrilir. Malzeme adları i18n.ts'te (rehber ile ortak). Kimlik burada yoksa JSON'daki Türkçe ad görünür,
// çökmez; oyun-adlari.test.ts bugünkü her kimliğin dört dilde çevrildiğini denetler (yeni veri eklenince test hatırlatır).
import { malzemeAdlari, type Dil } from "./i18n";
import type { Acilis } from "./types";

type Adlar = Record<Dil, Record<string, string>>;

/** Müşteri tipi adları (musteriler.json → id) */
export const musteriTipiAdlari: Adlar = {
  tr: { normal: "Müşteri", cocuk: "Çocuk", elestirmen: "Eleştirmen", vip: "VIP" },
  en: { normal: "Customer", cocuk: "Kid", elestirmen: "Critic", vip: "VIP" },
  ar: { normal: "زبون", cocuk: "طفل", elestirmen: "ناقد", vip: "كبار الشخصيات" },
  fa: { normal: "مشتری", cocuk: "کودک", elestirmen: "منتقد", vip: "وی‌آی‌پی" },
};

/** Mekanik adları (seviye.json → mekanikler[].id) */
export const mekanikAdlari: Adlar = {
  tr: { temel: "Sade krep", "coklu-musteri": "Birden fazla müşteri + 2. tava", tercih: "Kalınlık tercihleri", "uc-musteri": "3 müşteri aynı anda", "ileri-siparis": "Gelişmiş siparişler", "yogun-saat": "Yoğun saat" },
  en: { temel: "Plain crepe", "coklu-musteri": "Multiple customers + 2nd pan", tercih: "Thickness choices", "uc-musteri": "3 customers at once", "ileri-siparis": "Advanced orders", "yogun-saat": "Rush hour" },
  ar: { temel: "كريب سادة", "coklu-musteri": "عدة زبائن + مقلاة ثانية", tercih: "خيارات السماكة", "uc-musteri": "3 زبائن في وقت واحد", "ileri-siparis": "طلبات متقدمة", "yogun-saat": "ساعة الذروة" },
  fa: { temel: "کرپ ساده", "coklu-musteri": "چند مشتری + ماهیتابه دوم", tercih: "انتخاب ضخامت", "uc-musteri": "۳ مشتری هم‌زمان", "ileri-siparis": "سفارش‌های پیشرفته", "yogun-saat": "ساعت شلوغی" },
};

/** Kilometre taşı başlığı ve alt yazısı (seviye.json → kilometreTaslari[].seviye) */
export const kilometreMetinleri: Record<Dil, Record<number, { baslik: string; alt: string }>> = {
  tr: {
    10: { baslik: "YENİ MÜŞTERİLER!", alt: "Çocuk müşteriler geldi" },
    25: { baslik: "YENİ SOSLAR!", alt: "Bal sosu açıldı" },
    50: { baslik: "VIP MÜŞTERİLER!", alt: "VIP müşteriler ve fındık geldi" },
    100: { baslik: "MASTER CHEF!", alt: "Gelişmiş siparişler başladı" },
    250: { baslik: "PANCAKE LEGEND!", alt: "Efsanesin" },
    500: { baslik: "PANCAKE GOD!", alt: "Bu oyunun tanrısısın" },
    1000: { baslik: "SONSUZ USTA!", alt: "Sonu yok, devam et" },
  },
  en: {
    10: { baslik: "NEW CUSTOMERS!", alt: "Kid customers have arrived" },
    25: { baslik: "NEW SAUCES!", alt: "Honey sauce unlocked" },
    50: { baslik: "VIP CUSTOMERS!", alt: "VIP customers and hazelnut arrived" },
    100: { baslik: "MASTER CHEF!", alt: "Advanced orders have begun" },
    250: { baslik: "PANCAKE LEGEND!", alt: "You are a legend" },
    500: { baslik: "PANCAKE GOD!", alt: "You are the god of this game" },
    1000: { baslik: "ENDLESS MASTER!", alt: "There is no end, keep going" },
  },
  ar: {
    10: { baslik: "زبائن جدد!", alt: "وصل الزبائن الصغار" },
    25: { baslik: "صلصات جديدة!", alt: "تم فتح صلصة العسل" },
    50: { baslik: "زبائن كبار الشخصيات!", alt: "وصل زبائن كبار الشخصيات والبندق" },
    100: { baslik: "الشيف الأعظم!", alt: "بدأت الطلبات المتقدمة" },
    250: { baslik: "أسطورة الفطائر!", alt: "أنت أسطورة" },
    500: { baslik: "إله الفطائر!", alt: "أنت إله هذه اللعبة" },
    1000: { baslik: "المعلم الأبدي!", alt: "لا نهاية، تابع" },
  },
  fa: {
    10: { baslik: "مشتری‌های تازه!", alt: "مشتری‌های کودک آمدند" },
    25: { baslik: "سس‌های تازه!", alt: "سس عسل باز شد" },
    50: { baslik: "مشتری‌های وی‌آی‌پی!", alt: "مشتری‌های وی‌آی‌پی و فندق آمدند" },
    100: { baslik: "استاد سرآشپز!", alt: "سفارش‌های پیشرفته شروع شد" },
    250: { baslik: "افسانه پنکیک!", alt: "تو یک افسانه‌ای" },
    500: { baslik: "خدای پنکیک!", alt: "تو خدای این بازی هستی" },
    1000: { baslik: "استاد بی‌پایان!", alt: "پایانی نیست، ادامه بده" },
  },
};

// @lat: [[arayuz#Dil, yön ve tema]]
/** Bir açılışın (malzeme, müşteri tipi ya da mekanik) seçili dildeki adı; çeviri yoksa JSON'daki ad */
export function acilisAdi(a: Pick<Acilis, "tur" | "id" | "ad">, dil: Dil): string {
  const tablo = a.tur === "malzeme" ? malzemeAdlari : a.tur === "musteri" ? musteriTipiAdlari : mekanikAdlari;
  return tablo[dil]?.[a.id] ?? a.ad;
}

/** Kilometre taşının başlık ve alt yazısı; çeviri yoksa JSON'daki Türkçe metin */
export function kilometreMetni(k: { seviye: number; baslik: string; alt: string }, dil: Dil): { baslik: string; alt: string } {
  return kilometreMetinleri[dil]?.[k.seviye] ?? { baslik: k.baslik, alt: k.alt };
}
