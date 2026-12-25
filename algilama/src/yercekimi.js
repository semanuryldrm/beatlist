import { AYARLAR } from './ayarlar.js';

/**
 * Yerçekiminin hangi eksende ne kadar göründüğünü bulur.
 * Son 1 saniyedeki ölçümlerin her eksende ortanca (medyan) değerini alır.
 *
 * Ortalama yerine ortanca kullanıyoruz: kısa bir darbe ortalamayı kaydırır ama
 * ortancayı kaydırmaz. Telefonun yönü değişirse de yeni duruşa çabuk uyar.
 *
 * @param {{zaman: number, x: number, y: number, z: number}[]} olcumler eskiden
 *   yeniye sıralı, en az bir ölçüm (g)
 * @param {typeof AYARLAR} [ayarlar]
 * @returns {{x: number, y: number, z: number}} yerçekimi (g)
 */
export function yercekimiBul(olcumler, ayarlar = AYARLAR) {
  const sonZaman = olcumler[olcumler.length - 1].zaman;
  const sonOlcumler = olcumler.filter(
    (olcum) => olcum.zaman > sonZaman - ayarlar.yercekimiSuresiMs,
  );
  return {
    x: ortanca(sonOlcumler.map((olcum) => olcum.x)),
    y: ortanca(sonOlcumler.map((olcum) => olcum.y)),
    z: ortanca(sonOlcumler.map((olcum) => olcum.z)),
  };
}

/**
 * Ölçümden yerçekimini çıkarır ve geriye kalan titreşimin büyüklüğünü verir.
 * Çıkarma her eksende ayrı yapılır, böylece yatay sallama da dikey sallama
 * kadar iyi görünür. Duran telefonda sonuç 0'a yakın olmalıdır.
 *
 * @param {{x: number, y: number, z: number}} olcum g cinsinden ölçüm
 * @param {{x: number, y: number, z: number}} yercekimi yercekimiBul sonucu
 * @returns {number} titreşimin büyüklüğü (g)
 */
export function titresimHesapla(olcum, yercekimi) {
  return Math.hypot(
    olcum.x - yercekimi.x,
    olcum.y - yercekimi.y,
    olcum.z - yercekimi.z,
  );
}

/**
 * İki yerçekimi yönü arasındaki açı (derece); geçersiz yön için null.
 */
export function aciBul(a, b) {
  const normA = Math.hypot(a.x, a.y, a.z);
  const normB = Math.hypot(b.x, b.y, b.z);
  if (!Number.isFinite(normA) || !Number.isFinite(normB) || normA === 0 || normB === 0) return null;
  const kosinus = (a.x / normA) * (b.x / normB) + (a.y / normA) * (b.y / normB) + (a.z / normA) * (b.z / normB);
  return (Math.acos(Math.max(-1, Math.min(1, kosinus))) * 180) / Math.PI;
}

/** Sayılar sıraya dizilince ortada kalan değer */
function ortanca(sayilar) {
  const sirali = [...sayilar].sort((a, b) => a - b);
  return sirali[Math.floor(sirali.length / 2)];
}
