import { AYARLAR } from '../ayarlar.js';

/**
 * Kodu hep aynı olan demo binasını oluşturur, varsa dokunmaz.
 * Render yeniden başlayınca veritabanı sıfırlanır. Kod değişmediği için basılı QR geçerli kalır.
 */
export function demoBinasiOlustur(db, { ad, kod } = AYARLAR.demoBinasi) {
  db.prepare('INSERT OR IGNORE INTO binalar (ad, kod, olusturma_zamani) VALUES (?, ?, ?)').run(ad, kod, Date.now());
}
