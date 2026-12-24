/**
 * Ölçümden yerçekimini çıkarır ve geriye kalan titreşimin büyüklüğünü verir.
 * Duran telefonda sonuç 0'a yakın olmalıdır.
 *
 * @param {{x: number, y: number, z: number}} olcum g cinsinden ölçüm
 * @returns {number} titreşimin büyüklüğü (g)
 */
export function titresimHesapla(olcum) {
  // Telefon hangi yöne bakarsa baksın, dururken üç eksenin toplam büyüklüğü 1 g'dir
  const buyukluk = Math.hypot(olcum.x, olcum.y, olcum.z);
  return Math.abs(buyukluk - 1);
}
