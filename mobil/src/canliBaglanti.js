import { createContext } from 'react';
import { SUNUCU_ADRESI } from './sunucu';

export const CANLI_ADRES = SUNUCU_ADRESI.replace(/^http/, 'ws') + '/canli';

/** Bağlantının son durumu. app/_layout.js doldurur, ekranlar useContext ile okur. */
export const BaglantiDurumu = createContext('Bağlanıyor...');

// Bağlantının son hali ve telefonun sunucudaki kimliği.
// Kimlik POST /telefonlar cevabından gelir, bağlantı açılınca sunucuya yollanır.
let aktifSoket = null;
let telefonKimligi = null;

/** Telefonu sunucuya tanıtır. Bağlantı açıksa hemen "baglan" yollar, değilse açılınca yollar. */
export function telefonuTanit(id) {
  telefonKimligi = id;
  if (aktifSoket?.readyState === WebSocket.OPEN) {
    aktifSoket.send(JSON.stringify({ tip: 'baglan', telefonId: id }));
  }
}

/** Alarm-basladi gibi mesajları açık bağlantıdan yollar. Bağlantı yoksa false döner. */
export function canliMesajGonder(mesaj) {
  if (aktifSoket?.readyState === WebSocket.OPEN) {
    aktifSoket.send(JSON.stringify(mesaj));
    return true;
  }
  return false;
}

/**
 * Sunucuya canlı bağlantı açar, gelen her mesajı mesajGelince'ye verir.
 * Bağlantı koparsa 2 saniye sonra yeniden dener.
 * @param {(mesaj: object) => void} mesajGelince
 * @param {(durum: string) => void} durumDegisince
 * @returns {() => void} bağlantıyı kapatan fonksiyon
 */
export function canliBaglan(mesajGelince, durumDegisince) {
  let zamanlayici;
  let kapandi = false;

  function baglan() {
    durumDegisince('Bağlanıyor...');
    const ws = new WebSocket(CANLI_ADRES);
    aktifSoket = ws;

    ws.onopen = () => {
      // Telefon zaten tanıtıldıysa (katılım sonrası yeniden bağlanma) kimliğini yeniden yolla
      if (telefonKimligi !== null) {
        ws.send(JSON.stringify({ tip: 'baglan', telefonId: telefonKimligi }));
      }
      durumDegisince('Sunucuya bağlı');
    };
    ws.onmessage = (olay) => {
      let mesaj;
      try {
        mesaj = JSON.parse(olay.data);
      } catch {
        return;
      }
      mesajGelince(mesaj);
    };
    ws.onerror = () => {};
    ws.onclose = () => {
      if (kapandi) return;
      durumDegisince('Sunucuya bağlı değil');
      zamanlayici = setTimeout(baglan, 2000);
    };
  }

  baglan();

  return () => {
    kapandi = true;
    clearTimeout(zamanlayici);
    aktifSoket?.close();
  };
}
/** Telefonun sunucudaki kimliği. Katılım yapılmadıysa null. */
export function telefonKimligiGetir() {
  return telefonKimligi;
}