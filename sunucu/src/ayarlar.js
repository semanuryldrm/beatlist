// Sunucunun bütün ayarları bu dosyada durur.

export const AYARLAR = {
  port: Number(process.env.PORT) || 3000,
  veritabani: process.env.VERITABANI || 'beatlist.sqlite',

  // Çoklu onay: 5 saniye içinde en az 2 farklı telefon (S5)
  onaySuresiMs: 5_000,
  enAzTelefon: 2,

  // Alarmdan sonra 1 dakika yeni alarm başlatılmaz (S8)
  tekrarEngeliMs: 60_000,
};
