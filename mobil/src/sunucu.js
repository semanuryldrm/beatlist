// Sunucuyla konuşan bütün istekler buradan geçer.
// Adreslerin biçimi dokumanlar/api.md dosyasındadır.

export const SUNUCU_ADRESI = process.env.EXPO_PUBLIC_SUNUCU_ADRESI ?? 'http://localhost:3000';

/** Örnek: await istek('/saglik') ya da await istek('/telefonlar', { binaKodu, tur }) */
export async function istek(yol, veri) {
  const cevap = await fetch(SUNUCU_ADRESI + yol, {
    method: veri ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: veri ? JSON.stringify(veri) : undefined,
  });
  const sonuc = await cevap.json();
  if (!cevap.ok) throw new Error(sonuc.hata ?? 'Sunucu hatası');
  return sonuc;
}
