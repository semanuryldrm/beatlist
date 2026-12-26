import { Accelerometer } from 'expo-sensors';
import { algilayiciOlustur, AYARLAR } from '../../algilama/src/index.js';

/**
 * İvmeölçeri okur ve algilama/ kodundan geçirir.
 * Her ölçümde sonucGelince({ sabit, titresim, oran, sarsinti }) çağrılır.
 * Karar için ilk 10 saniye dolmalıdır, o zamana kadar oran null gelir.
 * @param {number} titresimEsigi g cinsinden, verilmezse algilama/ ayarındaki değer
 * @returns {() => void} algılamayı durduran fonksiyon
 */
export function algilamayiBaslat(sonucGelince, titresimEsigi = AYARLAR.titresimEsigi) {
  const algilayici = algilayiciOlustur({ ...AYARLAR, titresimEsigi });
  Accelerometer.setUpdateInterval(AYARLAR.olcumAraligiMs);
  const abonelik = Accelerometer.addListener(({ x, y, z }) => {
    sonucGelince(algilayici.olcumEkle({ zaman: Date.now(), x, y, z }));
  });
  return () => abonelik.remove();
}
