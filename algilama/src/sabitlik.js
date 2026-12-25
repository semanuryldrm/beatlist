import { AYARLAR } from './ayarlar.js';

/**
 * Telefon masada hareketsiz mi duruyor?
 * Elde veya cepte taşınan telefon burada elenir.
 *
 * @param {{zaman: number, titresim: number}[]} titresimler eskiden yeniye sıralı
 * @param {typeof AYARLAR} [ayarlar]
 * @returns {boolean} telefon sabitse true
 */
export function sabitMi(titresimler, ayarlar = AYARLAR) {
  if (titresimler.length === 0) return false;

  const ilkZaman = titresimler[0].zaman;
  const sonZaman = titresimler[titresimler.length - 1].zaman;
  if (sonZaman - ilkZaman < ayarlar.sabitlikSuresiMs) return false;

  // Son 3 saniyede tek bir büyük hareket bile varsa telefon sabit değildir
  const baslangic = sonZaman - ayarlar.sabitlikSuresiMs;
  return titresimler
    .filter((olcum) => olcum.zaman >= baslangic)
    .every((olcum) => olcum.titresim < ayarlar.sabitlikEsigi);
}
