// Henüz yazılmamış adreslerin geçici cevabı. Kart bitince bu satır yerini gerçek koda bırakır.
export function henuzYok(kart) {
  return (istek, cevap) => {
    cevap.status(501).json({ hata: `Bu bölüm henüz yazılmadı (kart ${kart})` });
  };
}
