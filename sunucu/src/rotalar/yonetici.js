import { Router } from 'express';
import { bagliMi } from '../servisler/canliBaglanti.js';
import { gecikmeleriHesapla } from '../servisler/gecikme.js';
import { binaBul } from '../veritabani.js';

export function yoneticiRotalari(db) {
  const rota = Router();

  rota.get('/:kod/telefonlar', (istek, cevap) => {
    const bina = binaBul(db, istek.params.kod);
    if (!bina) return cevap.status(404).json({ hata: 'Bina bulunamadı' });

    // Bildirim adresi bilerek yollanmaz, uygulamanın ona ihtiyacı yok
    const telefonlar = db.prepare('SELECT id, tur, rol FROM telefonlar WHERE bina_id = ? ORDER BY id').all(bina.id);
    cevap.json(telefonlar.map((telefon) => ({ ...telefon, bagli: bagliMi(bina.id, telefon.id) })));
  });

  rota.get('/:kod/alarmlar', (istek, cevap) => {
    const bina = binaBul(db, istek.params.kod);
    if (!bina) return cevap.status(404).json({ hata: 'Bina bulunamadı' });

    const alarmlar = db
      .prepare('SELECT id, karar_zamani AS kararZamani FROM alarmlar WHERE bina_id = ? ORDER BY id DESC')
      .all(bina.id);
    cevap.json(alarmlar.map((alarm) => ({ ...alarm, gecikmeler: gecikmeleriHesapla(db, alarm.id) })));
  });

  return rota;
}
