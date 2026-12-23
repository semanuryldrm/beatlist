/**
 * Bütün adımları birleştirir. Mobil uygulama sadece bunu kullanır.
 *
 * const algilayici = algilayiciOlustur();
 * const sonuc = algilayici.olcumEkle({ zaman, x, y, z });
 * if (sonuc.sarsinti) { ... sunucuya haber ver ... }
 */
export function algilayiciOlustur() {
  return {
    /**
     * @param {{zaman: number, x: number, y: number, z: number}} olcum
     * @returns {{sabit: boolean, titresim: number, oran: number|null, sarsinti: boolean}}
     */
    olcumEkle(olcum) {
      // YAPILACAK (A6): yerçekimi, sabitlik, STA/LTA ve süre adımlarını sırayla çağır
      return { sabit: false, titresim: 0, oran: null, sarsinti: false };
    },
  };
}
