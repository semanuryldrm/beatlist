import { createContext } from 'react';
import { SUNUCU_ADRESI } from './sunucu';

export const CANLI_ADRES = SUNUCU_ADRESI.replace(/^http/, 'ws') + '/canli';

/** Bağlantının son durumu. app/_layout.js doldurur, ekranlar useContext ile okur. */
export const BaglantiDurumu = createContext('Bağlanıyor...');

/**
 * Sunucuya canlı bağlantı açar, gelen her mesajı mesajGelince'ye verir.
 * Bağlantı koparsa 2 saniye sonra yeniden dener.
 * @param {(mesaj: object) => void} mesajGelince
 * @param {(durum: string) => void} durumDegisince
 * @returns {() => void} bağlantıyı kapatan fonksiyon
 */
export function canliBaglan(mesajGelince, durumDegisince) {
  // YAPILACAK (M7): açılınca "baglan" mesajını telefonId ile yolla
  let ws;
  let zamanlayici;
  let kapandi = false;

  function baglan() {
    durumDegisince('Bağlanıyor...');
    ws = new WebSocket(CANLI_ADRES);
    ws.onopen = () => durumDegisince('Sunucuya bağlı');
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
    ws.close();
  };
}
