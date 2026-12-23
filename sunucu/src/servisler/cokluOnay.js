/**
 * Yeni bir sarsıntı haberinden sonra alarm verilecek mi, ona karar verir.
 *
 * Kural: aynı binadan 5 saniye içinde en az 2 FARKLI telefon haber vermeli.
 * Son alarmın üzerinden 1 dakika geçmediyse yeni alarm verilmez.
 *
 * @returns {{id: number, kararZamani: number}|null} alarm kaydı, alarm yoksa null
 */
export function alarmKarariVer(db, binaId, simdi = Date.now()) {
  // YAPILACAK (S5): çoklu onay
  // YAPILACAK (S8): 1 dakika tekrar engeli
  return null;
}
