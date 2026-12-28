import { Router } from 'express';
import { AYARLAR } from '../ayarlar.js';
import { barkYolla } from '../servisler/barkBildirimi.js';
import { alarmiYolla } from '../servisler/canliBaglanti.js';
import { alarmKarariVer } from '../servisler/cokluOnay.js';
import { ntfyYolla } from '../servisler/ntfyAkisi.js';
import { pushYolla } from '../servisler/pushBildirimi.js';
import { binaBul, telefonBul } from '../veritabani.js';

export function sarsintiRotalari(db) {
  const rota = Router();

  rota.post('/', (istek, cevap) => {
    const sunucuZamani = Date.now(); // İlk satırda alınır, gecikme buradan hesaplanır
    const { telefonId, telefonZamani } = istek.body ?? {};

    const telefon = telefonBul(db, telefonId);
    if (!telefon) return cevap.status(404).json({ hata: 'Telefon bulunamadı' });

    const { lastInsertRowid } = db
      .prepare('INSERT INTO sarsintilar (bina_id, telefon_id, telefon_zamani, sunucu_zamani) VALUES (?, ?, ?, ?)')
      .run(telefon.bina_id, telefon.id, Number.isInteger(telefonZamani) ? telefonZamani : null, sunucuZamani);

    const alarm = alarmKarariVer(db, telefon.bina_id, sunucuZamani);
    if (alarm) {
      alarmiYolla(telefon.bina_id, alarm);
      ntfyYolla(telefon.bina_id, alarm);

      // Push ve Bark beklenmez (await yok), yoksa cevap ve canlı bağlantı gecikir
      const adresler = db
        .prepare("SELECT bildirim_adresi FROM telefonlar WHERE bina_id = ? AND tur = 'android' AND bildirim_adresi IS NOT NULL")
        .all(telefon.bina_id)
        .map((satir) => satir.bildirim_adresi);
      pushYolla(adresler, alarm);
      if (telefon.bina_id === binaBul(db, AYARLAR.demoBinasi.kod)?.id) barkYolla(AYARLAR.bark);
    }

    cevap.status(201).json({ id: Number(lastInsertRowid), alarm: alarm !== null });
  });

  return rota;
}
