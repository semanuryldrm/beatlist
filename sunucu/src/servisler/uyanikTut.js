import { AYARLAR } from '../ayarlar.js';

/**
 * Sunucunun kendi internet adresine düzenli istek atar.
 * Render'ın ücretsiz planı 15 dakika istek gelmeyen sunucuyu uyutur, bu istekler onu uyanık tutar.
 *
 * @param {string|undefined} adres Render bunu RENDER_EXTERNAL_URL ile verir. Bilgisayarda boştur, istek atılmaz.
 * @returns durdurmak için kullanılacak zamanlayıcı, adres yoksa null
 */
export function uyanikTut(adres, aralikMs = AYARLAR.uyanikTutmaMs) {
  if (!adres) return null;

  return setInterval(async () => {
    try {
      const cevap = await fetch(new URL('/saglik', adres), { signal: AbortSignal.timeout(30_000) });
      await cevap.arrayBuffer(); // Cevap okunmazsa bağlantı açık kalır
      if (!cevap.ok) console.error('Uyanık tutma isteği başarısız:', cevap.status);
    } catch (hata) {
      console.error('Uyanık tutma isteği yollanamadı:', hata.message); // Sunucu durmaz, sonraki istekte yeniden dener
    }
  }, aralikMs);
}
