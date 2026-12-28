import { useSyncExternalStore } from 'react';
import { AYARLAR } from '../../algilama/src/index.js';
import { ayarDeposuKur } from './ayarDeposu';
import { istek } from './sunucu';

// Eşik ve bekleme süresi bütün bina için ortaktır. Yönetici ekranından değişir, sunucuda durur.

// K1 ve K2'nin seçtiği değer (g). Sunucudan eşik gelmezse bu kullanılır
export const ONERILEN_ESIK = AYARLAR.titresimEsigi;
// Bunun altındaki titreşimde telefon zaten sabit sayılıyor
export const EN_KUCUK_ESIK = AYARLAR.sabitlikEsigi;
export const EN_BUYUK_ESIK = 0.3;

const depo = ayarDeposuKur();

/** Telefon bir binaya katılınca çağrılır, önceki binanın ayarı kullanılmaz. */
export const binaSec = depo.binaSec;

/** Sunucunun canlı bağlantıdan yolladığı ayarı uygular. */
export function ayarGeldi(mesaj) {
  depo.uygula(mesaj.binaKodu, mesaj);
}

/** Ayarı sunucudan okur. Okunamazsa hata fırlatır, son bilinen ayar geçerli kalır. */
export async function ayariOku(binaKodu) {
  depo.uygula(binaKodu, await istek(`/binalar/${binaKodu}`));
}

/** Yöneticinin seçtiği değeri kaydeder. @param {'esikG' | 'alarmBeklemeSn'} alan */
export async function ayariKaydet(binaKodu, alan, deger) {
  depo.uygula(binaKodu, await istek(`/binalar/${binaKodu}`, { [alan]: deger }, 'PATCH'));
}

/** Sunucudaki ayar: { esikG, alarmBeklemeSn }. Sunucu bir ayarı bilmiyorsa o alan null olur. */
export function useBinaAyari() {
  return useSyncExternalStore(depo.dinle, depo.getir, depo.getir);
}

/** Şu an geçerli eşik (g). Sunucudan uygun bir değer gelmediyse önerilen eşiktir. */
export function esikGetir() {
  const { esikG } = depo.getir();
  const uygun = Number.isFinite(esikG) && esikG >= EN_KUCUK_ESIK && esikG <= EN_BUYUK_ESIK;
  return uygun ? esikG : ONERILEN_ESIK;
}

/** Geçerli eşiği verir, değişince ekranı yeniler. */
export function useEsik() {
  return useSyncExternalStore(depo.dinle, esikGetir, esikGetir);
}

/** 0.08 -> "0,08 g" */
export function gYaz(deger) {
  return `${String(deger).replace('.', ',')} g`;
}
