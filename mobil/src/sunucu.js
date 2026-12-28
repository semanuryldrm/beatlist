// Sunucuyla konuşan bütün istekler buradan geçer.
// Adreslerin biçimi dokumanlar/api.md dosyasındadır.

export const SUNUCU_ADRESI = process.env.EXPO_PUBLIC_SUNUCU_ADRESI ?? 'http://localhost:3000';

/**
 * Örnek: await istek('/saglik') ya da await istek('/telefonlar', { binaKodu, tur })
 * Veri varsa POST yollanır, başka yöntem gerekiyorsa üçüncü değer olarak yazılır.
 */
export async function istek(yol, veri, yontem = veri ? 'POST' : 'GET') {
  const cevap = await fetch(SUNUCU_ADRESI + yol, {
    method: yontem,
    headers: { 'Content-Type': 'application/json' },
    body: veri ? JSON.stringify(veri) : undefined,
  });
  const sonuc = await cevap.json();
  if (!cevap.ok) throw new Error(sonuc.hata ?? 'Sunucu hatası');
  return sonuc;
}
