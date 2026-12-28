import { useSyncExternalStore } from 'react';
import { AYARLAR } from '../../algilama/src/index.js';
import { istek } from './sunucu';

// Eşik bütün bina için ortaktır, yönetici ekranından değiştirilir ve sunucuda durur.

// K1 ve K2'nin seçtiği değer (g). Sunucudan eşik gelmezse bu kullanılır
export const ONERILEN_ESIK = AYARLAR.titresimEsigi;
// Bunun altındaki titreşimde telefon zaten sabit sayılıyor
export const EN_KUCUK_ESIK = AYARLAR.sabitlikEsigi;
export const EN_BUYUK_ESIK = 0.3;

let esik = ONERILEN_ESIK;
let okunanBina = null;
const dinleyenler = new Set();

/** Şu an geçerli eşik (g) */
export function esikGetir() {
  return esik;
}

/** Sunucudan gelen eşiği uygular. Değer yoksa ya da bozuksa önerilen eşiğe döner. */
export function esikUygula(deger) {
  const uygun = Number.isFinite(deger) && deger >= EN_KUCUK_ESIK && deger <= EN_BUYUK_ESIK;
  esik = uygun ? deger : ONERILEN_ESIK;
  dinleyenler.forEach((haberVer) => haberVer());
}

/** Binanın eşiğini sunucudan okur. Okunamazsa son bilinen eşik geçerli kalır. */
export async function esigiOku(binaKodu) {
  // Başka binaya geçildiyse eski binanın eşiği kullanılmaz
  if (binaKodu !== okunanBina) esikUygula(null);
  okunanBina = binaKodu;
  const bina = await istek(`/binalar/${binaKodu}`);
  if (binaKodu === okunanBina) esikUygula(bina.esikG);
}

/** Geçerli eşiği verir, değişince ekranı yeniler. */
export function useEsik() {
  return useSyncExternalStore(dinle, esikGetir, esikGetir);
}

function dinle(haberVer) {
  dinleyenler.add(haberVer);
  return () => dinleyenler.delete(haberVer);
}

/** 0.08 -> "0,08 g" */
export function gYaz(deger) {
  return `${String(deger).replace('.', ',')} g`;
}
