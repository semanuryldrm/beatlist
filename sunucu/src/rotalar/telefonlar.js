import { Router } from 'express';
import { binaBul } from '../veritabani.js';

export function telefonRotalari(db) {
  const rota = Router();

  rota.post('/', (istek, cevap) => {
    const { binaKodu, tur, rol = 'sakin', bildirimAdresi = null } = istek.body ?? {};

    if (!['android', 'ios'].includes(tur)) {
      return cevap.status(400).json({ hata: 'tur "android" veya "ios" olmalı' });
    }
    if (!['sakin', 'yonetici'].includes(rol)) {
      return cevap.status(400).json({ hata: 'rol "sakin" veya "yonetici" olmalı' });
    }
    if (bildirimAdresi !== null && typeof bildirimAdresi !== 'string') {
      return cevap.status(400).json({ hata: 'bildirimAdresi yazı veya null olmalı' });
    }
    const bina = binaBul(db, binaKodu);
    if (!bina) return cevap.status(404).json({ hata: 'Bina bulunamadı' });

    const { lastInsertRowid } = db
      .prepare('INSERT INTO telefonlar (bina_id, tur, rol, bildirim_adresi, kayit_zamani) VALUES (?, ?, ?, ?, ?)')
      .run(bina.id, tur, rol, bildirimAdresi, Date.now());

    cevap.status(201).json({ id: Number(lastInsertRowid), binaId: bina.id, binaAdi: bina.ad });
  });

  return rota;
}
