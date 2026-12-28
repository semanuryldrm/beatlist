import { AYARLAR } from '../ayarlar.js';

/**
 * Yeni bir sarsıntı haberinden sonra alarm verilecek mi, ona karar verir.
 *
 * Kural: aynı binadan 5 saniye içinde en az 2 FARKLI telefon haber vermeli.
 * Son alarmın üzerinden 15 saniye geçmediyse yeni alarm verilmez.
 *
 * @returns {{id: number, kararZamani: number}|null} alarm kaydı, alarm yoksa null
 */
export function alarmKarariVer(db, binaId, simdi = Date.now()) {
  // Tekrar engeli (S8): sadece bu binanın son alarmına bakılır
  const sonAlarm = db.prepare('SELECT MAX(karar_zamani) AS zaman FROM alarmlar WHERE bina_id = ?').get(binaId);
  if (sonAlarm.zaman !== null && simdi - sonAlarm.zaman < AYARLAR.tekrarEngeliMs) return null;

  // Çoklu onay (S5): son 5 saniyede haber veren her telefonun ilk haberi, eskiden yeniye.
  // GROUP BY sayesinde aynı telefonun iki haberi tek satır olur.
  const haberler = db
    .prepare(
      `SELECT telefon_id, MIN(sunucu_zamani) AS zaman
       FROM sarsintilar
       WHERE bina_id = ? AND sunucu_zamani BETWEEN ? AND ?
       GROUP BY telefon_id
       ORDER BY zaman`,
    )
    .all(binaId, simdi - AYARLAR.onaySuresiMs, simdi);
  if (haberler.length < AYARLAR.enAzTelefon) return null;

  const { lastInsertRowid } = db
    .prepare('INSERT INTO alarmlar (bina_id, ilk_haber_zamani, ikinci_haber_zamani, karar_zamani) VALUES (?, ?, ?, ?)')
    .run(binaId, haberler[0].zaman, haberler[1].zaman, simdi);

  return { id: Number(lastInsertRowid), kararZamani: simdi };
}
