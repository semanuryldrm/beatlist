/**
 * Bir alarmın telefonlardaki gecikmesini hesaplar (milisaniye).
 * Bütün zamanlar sunucunun saatidir, telefonların saati kullanılmaz.
 *
 * Cevap yollamayan telefonda iki süre de null olur, uygulama bunu "cevap yok" diye gösterir.
 */
export function gecikmeleriHesapla(db, alarmId) {
  return db
    .prepare(
      `SELECT t.id AS telefonId,
              c.basladi_zamani - a.ilk_haber_zamani AS ilkHaberden,
              c.basladi_zamani - a.ikinci_haber_zamani AS ikinciHaberden
       FROM alarmlar a
       JOIN telefonlar t ON t.bina_id = a.bina_id AND t.kayit_zamani <= a.karar_zamani
       LEFT JOIN alarm_cevaplari c ON c.alarm_id = a.id AND c.telefon_id = t.id
       WHERE a.id = ?
       ORDER BY t.id`,
    )
    .all(alarmId)
    .map((satir) => ({ ...satir }));
}
