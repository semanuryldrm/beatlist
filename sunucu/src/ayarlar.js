// Sunucunun bütün ayarları bu dosyada durur.

export const AYARLAR = {
  port: Number(process.env.PORT) || 3000,
  veritabani: process.env.VERITABANI || 'beatlist.sqlite',

  // Çoklu onay: 5 saniye içinde en az 2 farklı telefon (S5)
  onaySuresiMs: 5_000,
  enAzTelefon: 2,

  // Alarmdan sonra bu süre boyunca yeni alarm başlatılmaz (S8).
  // Yönetici her bina için en az ve en çok arasında değiştirebilir.
  alarmBeklemeSn: { varsayilan: 15, enAz: 10, enCok: 60 },

  // Telefonların titreşim eşiği (g), yönetici her bina için değiştirebilir.
  // Varsayılan ve en az değer algilama/src/ayarlar.js ile aynı olmalı, test bunu denetler.
  esikG: { varsayilan: 0.08, enAz: 0.07, enCok: 0.3 },

  // Her açılışta hazır olan bina, kodu değişirse basılı QR geçersiz olur (S12)
  demoBinasi: { ad: 'Demo Binası', kod: 'BEAT26' },

  // iPhone'lara kapalıyken uyarı (Bark), yalnızca demo binasının alarmında gider.
  // Anahtarlar gizlidir, Render ayarlarında virgülle ayrılır. Boşsa bir şey yollanmaz.
  bark: {
    adres: 'https://api.day.app/push',
    anahtarlar: (process.env.BARK_ANAHTARLARI ?? '').split(',').map((a) => a.trim()).filter(Boolean),
    sureMs: 10_000,
  },

  // Render 15 dakika istek gelmezse uyutur, 10 dakikada bir istek atılır (S12)
  uyanikTutmaMs: 10 * 60_000,
};
