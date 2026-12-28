import { Accelerometer } from 'expo-sensors';
import { algilayiciOlustur, AYARLAR } from '../../algilama/src/index.js';

/**
 * İvmeölçeri okur ve algilama/ kodundan geçirir.
 * Her ölçümde sonucGelince({ sabit, titresim, oran, sarsinti }) çağrılır.
 * Karar için ilk 10 saniye dolmalıdır, o zamana kadar oran null gelir.
 * @param {() => number} esikGetir geçerli eşiği verir (g). Eşik değişince algılama baştan
 *   başlamaz, yeni değer sonraki ölçümde kullanılır, yani 10 saniyelik hazırlık tekrarlanmaz.
 * @returns {() => void} algılamayı durduran fonksiyon
 */
export function algilamayiBaslat(sonucGelince, esikGetir) {
  const ayarlar = { ...AYARLAR };
  const algilayici = algilayiciOlustur(ayarlar);
  Accelerometer.setUpdateInterval(AYARLAR.olcumAraligiMs);
  const abonelik = Accelerometer.addListener(({ x, y, z }) => {
    ayarlar.titresimEsigi = esikGetir();
    sonucGelince(algilayici.olcumEkle({ zaman: Date.now(), x, y, z }));
  });
  return () => abonelik.remove();
}
