import { WebSocketServer } from 'ws';

/**
 * Açık uygulamalarla canlı bağlantıyı kurar. Adres: ws://.../canli
 * Mesaj biçimleri dokumanlar/api.md dosyasındadır.
 */
export function canliBaglantiKur(sunucu, db) {
  const wss = new WebSocketServer({ server: sunucu, path: '/canli' });

  wss.on('connection', (baglanti) => {
    baglanti.on('error', (hata) => console.error('Bağlantı hatası:', hata.message));

    // YAPILACAK (S6): "baglan" mesajıyla telefonu binasına bağla
    // YAPILACAK (S10): "alarm-basladi" cevabını kaydet
    baglanti.send(JSON.stringify({ tip: 'merhaba' }));
  });

  return wss;
}

/** Alarmı yalnızca o binanın bağlı telefonlarına yollar. */
export function alarmiYolla(binaId, alarm) {
  // YAPILACAK (S6)
}
