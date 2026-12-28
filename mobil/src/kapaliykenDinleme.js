import { requireOptionalNativeModule } from 'expo';
import { AYARLAR } from '../../algilama/src/index.js';
import { EN_BUYUK_ESIK } from './binaAyari';
import { SUNUCU_ADRESI } from './sunucu';

/**
 * modules/kapaliyken-dinleme: uygulama kapalıyken ya da ekran kilitliyken sarsıntıyı ölçen Android kodu.
 * iPhone'da ve Expo Go'da yoktur, orada null olur ve aşağıdakiler bir şey yapmaz.
 */
const modul = requireOptionalNativeModule('KapaliykenDinleme');

export const DINLEME_VAR = modul !== null;

export function dinlemeAcikMi() {
  return modul?.acikMi() ?? false;
}

/** @param {object} katilim POST /telefonlar gövdesi, servis sunucuya bununla katılır */
export function dinlemeyiBaslat(katilim) {
  modul?.baslat(JSON.stringify({ sunucu: SUNUCU_ADRESI, katilim, algilama: AYARLAR, enBuyukEsik: EN_BUYUK_ESIK }));
}

/** Dinleme açıksa yeni bina ve ayarlarla sürdürür. Bir hata katılmayı ya da açılışı bozmaz. */
export function dinlemeyiYenile(katilim) {
  try {
    if (dinlemeAcikMi()) dinlemeyiBaslat(katilim);
  } catch (hata) {
    console.warn(hata);
  }
}

export function dinlemeyiDurdur() {
  modul?.durdur();
}

/** Pil tasarrufu dinlemeyi durdurmasın diye izin penceresini açar. */
export function pilIzniIste() {
  modul?.pilIzniIste();
}
