import { createContext } from 'react';
import { AppState } from 'react-native';
import { SUNUCU_ADRESI } from './sunucu';

export const CANLI_ADRES = SUNUCU_ADRESI.replace(/^http/, 'ws') + '/canli';

/** Bağlantının son durumu. app/_layout.js doldurur, ekranlar useContext ile okur. */
export const BaglantiDurumu = createContext('Bağlanıyor...');

// Bağlantının son hali ve telefonun sunucudaki kimliği.
// Kimlik POST /telefonlar cevabından gelir, bağlantı açılınca sunucuya yollanır.
let aktifSoket = null;
let telefonKimligi = null;
let cihazKimligi = null;

// Bağlantı koptukça beklenecek süreler, sonuncusu tekrar eder
const BEKLEMELER_MS = [1000, 2000, 4000, 5000];

// Sunucu 20 saniyede bir "yokla" yollar. İkisi üst üste gelmezse bağlantı sessizce kopmuştur
const SESSIZLIK_SINIRI_MS = 50_000;

/** Telefonu sunucuya tanıtır. Bağlantı açıksa hemen "baglan" yollar, değilse açılınca yollar. */
export function telefonuTanit(id, cihazId) {
  telefonKimligi = id;
  cihazKimligi = cihazId;
  canliMesajGonder({ tip: 'baglan', telefonId: id, cihazId });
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
 * Bağlantı koparsa 1, 2, 4 ve en fazla 5 saniye bekleyip yeniden dener.
 * Uygulama arka plandan dönünce ya da sunucudan uzun süre ses çıkmayınca beklemeden yeniden bağlanır.
 * @param {(mesaj: object) => void} mesajGelince
 * @param {(durum: string) => void} durumDegisince
 * @returns {() => void} bağlantıyı kapatan fonksiyon
 */
export function canliBaglan(mesajGelince, durumDegisince) {
  let zamanlayici;
  let sessizlik;
  let deneme = 0;
  let arkaPlandaydi = false;

  function baglan() {
    clearTimeout(zamanlayici);
    clearTimeout(sessizlik);
    let yoklaniyor = false;
    durumDegisince('Bağlanıyor...');
    const eskisi = aktifSoket;
    const ws = new WebSocket(CANLI_ADRES);
    aktifSoket = ws;
    eskisi?.close();

    ws.onopen = () => {
      if (ws !== aktifSoket) return;
      deneme = 0;
      // Telefon zaten tanıtıldıysa (katılım sonrası yeniden bağlanma) kimliğini yeniden yolla
      if (telefonKimligi !== null) {
        canliMesajGonder({ tip: 'baglan', telefonId: telefonKimligi, cihazId: cihazKimligi });
      }
      durumDegisince('Sunucuya bağlı');
    };
    ws.onmessage = (olay) => {
      if (ws !== aktifSoket) return;
      let mesaj;
      try {
        mesaj = JSON.parse(olay.data);
      } catch {
        return;
      }
      // Eski sunucu "yokla" yollamaz, o zaman sessizlik kopma sayılmaz
      if (mesaj.tip === 'yokla') yoklaniyor = true;
      if (yoklaniyor) {
        clearTimeout(sessizlik);
        sessizlik = setTimeout(baglan, SESSIZLIK_SINIRI_MS);
      }
      mesajGelince(mesaj);
    };
    ws.onerror = () => {};
    ws.onclose = () => {
      // Yerine yenisi açıldıysa eski bağlantının kapanması önemsizdir
      if (ws !== aktifSoket) return;
      clearTimeout(sessizlik);
      durumDegisince('Sunucuya bağlı değil');
      zamanlayici = setTimeout(baglan, BEKLEMELER_MS[Math.min(deneme, BEKLEMELER_MS.length - 1)]);
      deneme += 1;
    };
  }

  baglan();

  const durumAboneligi = AppState.addEventListener('change', (durum) => {
    if (durum === 'background') arkaPlandaydi = true;
    if (durum === 'active' && arkaPlandaydi) {
      arkaPlandaydi = false;
      deneme = 0;
      baglan();
    }
  });

  return () => {
    durumAboneligi.remove();
    clearTimeout(zamanlayici);
    clearTimeout(sessizlik);
    const ws = aktifSoket;
    aktifSoket = null;
    ws?.close();
  };
}

/** Telefonun sunucudaki kimliği. Katılım yapılmadıysa null. */
export function telefonKimligiGetir() {
  return telefonKimligi;
}
