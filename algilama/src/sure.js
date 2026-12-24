import { AYARLAR } from './ayarlar.js';

/**
 * Titreşim en az 1 saniye sürdü mü?
 * Düşme ve masaya vurma gibi kısa darbeler burada elenir.
 *
 * Dikkat: süreyi STA/LTA oranından değil titreşimin kendisinden ölç.
 * Kısa bir darbe bile oranı yaklaşık 1 saniye yüksek tutar.
 *
 * @param {{zaman: number, titresim: number}[]} titresimler eskiden yeniye sıralı
 * @param {typeof AYARLAR} [ayarlar]
 * @returns {boolean} yeterince uzun sürdüyse true
 */
export function yeterinceUzunMu(titresimler, ayarlar = AYARLAR) {
  // Eşik henüz seçilmediyse (A5) karar verilemez
  if (ayarlar.titresimEsigi === null) return false;

  // En son sarsıntının eşiği ilk ve son aştığı anlar
  let ilkAsma = null;
  let sonAsma = null;

  for (const { zaman, titresim } of titresimler) {
    if (titresim <= ayarlar.titresimEsigi) continue;

    // Sallarken titreşim anlık olarak sıfıra iner. Kısa boşluk aynı sarsıntının
    // devamıdır, uzun boşluktan sonra yeni bir sarsıntı başlar.
    if (sonAsma === null || zaman - sonAsma > ayarlar.enFazlaBoslukMs) {
      ilkAsma = zaman;
    }
    sonAsma = zaman;
  }

  return sonAsma !== null && sonAsma - ilkAsma >= ayarlar.enAzSureMs;
}
