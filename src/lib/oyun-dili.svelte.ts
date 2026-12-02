// Oyun ekranlarının dili: Profil → Dil ile seçilir, cihazda saklanır (tema.svelte.ts ile aynı desen). Bilgi sayfaları ve
// rehber adresteki dili kullanır; bu ayar yalnız oyun ekranlarını (menü, Profil, Fişlerim, İzinler, oyun) etkiler.
import { diller, yon, type Dil } from "./i18n";
import { kayitliDil, oyunSozlugu } from "./oyun-sozluk";

const ANAHTAR = "dil";

function kayitOku(): Dil {
  if (typeof window === "undefined") return "tr";
  try {
    return kayitliDil(localStorage.getItem(ANAHTAR));
  } catch {
    return "tr";
  }
}

// @lat: [[arayuz#Dil, yön ve tema]]
class OyunDili {
  // Sunucuda (SSR) Türkçe; tarayıcıda cihazdaki seçim. Node 25+ SSR'de global bir localStorage nesnesi (getItem yok) tanımlar,
  // bu yüzden window'a bakılır.
  dil = $state<Dil>(kayitOku());

  /** Seçili dilin metinleri */
  get m() {
    return oyunSozlugu(this.dil);
  }

  get yon() {
    return yon(this.dil);
  }

  sec(dil: Dil) {
    if (!(diller as readonly string[]).includes(dil)) return;
    this.dil = dil;
    if (typeof document !== "undefined") {
      const html = document.documentElement;
      html.lang = dil;
      html.dir = yon(dil);
      if (dil === "tr") delete html.dataset.oyunDili;
      else html.dataset.oyunDili = dil;
    }
    if (typeof localStorage !== "undefined") {
      try {
        if (dil === "tr") localStorage.removeItem(ANAHTAR);
        else localStorage.setItem(ANAHTAR, dil);
      } catch {
        // özel pencere ya da dolu depo: seçim bu oturumda geçerli kalır
      }
    }
  }
}

export const oyunDili = new OyunDili();
