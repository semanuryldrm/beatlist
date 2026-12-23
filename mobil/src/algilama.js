import { algilayiciOlustur, AYARLAR } from '../../algilama/src/index.js';

/**
 * İvmeölçeri okur ve algilama/ kodundan geçirir.
 * Her ölçümde sonucGelince({ sabit, titresim, oran, sarsinti }) çağrılır.
 * @returns {() => void} algılamayı durduran fonksiyon
 */
export function algilamayiBaslat(sonucGelince) {
  const algilayici = algilayiciOlustur();
  // YAPILACAK (M11): Accelerometer'ı AYARLAR.olcumAraligiMs aralığıyla dinle,
  // her ölçümü algilayici.olcumEkle ile ver, sonucu sonucGelince'ye yolla
  return () => {};
}
