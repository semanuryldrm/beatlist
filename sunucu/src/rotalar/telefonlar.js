import { Router } from 'express';
import { binaBul } from '../veritabani.js';

export function telefonRotalari(db) {
  const rota = Router();

  rota.post('/', (istek, cevap) => {
    const { binaKodu, tur, rol = 'sakin', bildirimAdresi = null, cihazId = null } = istek.body ?? {};

    if (!['android', 'ios'].includes(tur)) {
      return cevap.status(400).json({ hata: 'tur "android" veya "ios" olmalı' });
    }
    if (!['sakin', 'yonetici'].includes(rol)) {
      return cevap.status(400).json({ hata: 'rol "sakin" veya "yonetici" olmalı' });
    }
    if (bildirimAdresi !== null && typeof bildirimAdresi !== 'string') {
      return cevap.status(400).json({ hata: 'bildirimAdresi yazı veya null olmalı' });
    }
    if (cihazId !== null && (typeof cihazId !== 'string' || !cihazId.trim())) {
      return cevap.status(400).json({ hata: 'cihazId dolu bir yazı veya null olmalı' });
    }
    const bina = binaBul(db, binaKodu);
    if (!bina) return cevap.status(404).json({ hata: 'Bina bulunamadı' });

    // Aynı cihaz yeniden katılırsa yeni satır açılmaz, numarası aynı kalır
    const kayitli = cihazId && db.prepare('SELECT id, bina_id FROM telefonlar WHERE cihaz_id = ?').get(cihazId);
    if (kayitli) {
      // Bina değiştiyse kayıt zamanı yenilenir, eski alarmlarda "cevap yok" görünmesin
      db.prepare(
        `UPDATE telefonlar
         SET tur = ?, rol = ?, bildirim_adresi = ?,
             kayit_zamani = CASE WHEN bina_id = ? THEN kayit_zamani ELSE ? END,
             bina_id = ?
         WHERE id = ?`,
      ).run(tur, rol, bildirimAdresi, bina.id, Date.now(), bina.id, kayitli.id);
      return cevap.json({ id: kayitli.id, binaId: bina.id, binaAdi: bina.ad });
    }

    const { lastInsertRowid } = db
      .prepare('INSERT INTO telefonlar (bina_id, tur, rol, bildirim_adresi, cihaz_id, kayit_zamani) VALUES (?, ?, ?, ?, ?, ?)')
      .run(bina.id, tur, rol, bildirimAdresi, cihazId, Date.now());

    cevap.status(201).json({ id: Number(lastInsertRowid), binaId: bina.id, binaAdi: bina.ad });
  });

  return rota;
}
