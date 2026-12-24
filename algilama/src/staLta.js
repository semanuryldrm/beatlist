import { AYARLAR } from './ayarlar.js';

/**
 * STA/LTA oranını hesaplar.
 * STA son 1 saniyenin, LTA son 10 saniyenin ortalama titreşimidir.
 * Ortam sakinken oran 1'e yakındır, sarsıntı başlayınca hızla yükselir.
 *
 * Pencereler ölçüm sayısına göre değil zamana göre alınır, çünkü telefon
 * her zaman tam 20 ms'de bir ölçüm vermeyebilir. LTA penceresi STA'yı da
 * içerdiği için oran en fazla yaklaşık 10 olabilir.
 *
 * @param {{zaman: number, titresim: number}[]} titresimler eskiden yeniye sıralı
 * @param {typeof AYARLAR} [ayarlar]
 * @returns {number|null} oran; 10 saniyelik veri henüz dolmadıysa null
 */
export function staLtaOrani(titresimler, ayarlar = AYARLAR) {
  if (titresimler.length === 0) return null;

  const ilkZaman = titresimler[0].zaman;
  const sonZaman = titresimler[titresimler.length - 1].zaman;
  if (sonZaman - ilkZaman < ayarlar.ltaSuresiMs) return null;

  const sta = ortalama(titresimler, sonZaman - ayarlar.staSuresiMs);
  const lta = ortalama(titresimler, sonZaman - ayarlar.ltaSuresiMs);

  // Ortam çok sakinken LTA sıfıra yaklaşır, alt sınır sıfıra bölmeyi önler
  return sta / Math.max(lta, ayarlar.enKucukLta);
}

/** Verilen andan sonraki titreşimlerin ortalaması */
function ortalama(titresimler, baslangic) {
  let toplam = 0;
  let adet = 0;
  for (const { zaman, titresim } of titresimler) {
    if (zaman > baslangic) {
      toplam += titresim;
      adet += 1;
    }
  }
  return toplam / adet;
}
