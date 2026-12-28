// Sunucunun bütün ayarları bu dosyada durur.

export const AYARLAR = {
  port: Number(process.env.PORT) || 3000,
  veritabani: process.env.VERITABANI || 'beatlist.sqlite',

  // Çoklu onay: 5 saniye içinde en az 2 farklı telefon (S5)
  onaySuresiMs: 5_000,
  enAzTelefon: 2,

  // Alarmdan sonra 15 saniye yeni alarm başlatılmaz (S8)
  tekrarEngeliMs: 15_000,

  // Her açılışta hazır olan bina, kodu değişirse basılı QR geçersiz olur (S12)
  demoBinasi: { ad: 'Demo Binası', kod: 'BEAT26' },

  // Render 15 dakika istek gelmezse uyutur, 10 dakikada bir istek atılır (S12)
  uyanikTutmaMs: 10 * 60_000,
};
