import { randomInt } from 'node:crypto';
import { Router } from 'express';
import QRCode from 'qrcode';
import { binaBul } from '../veritabani.js';

// Elle yazarken karışan 0/O ve 1/I yok
const HARFLER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const KOD_UZUNLUGU = 6;

function kodUret() {
  return Array.from({ length: KOD_UZUNLUGU }, () => HARFLER[randomInt(HARFLER.length)]).join('');
}

/** Cevaba QR resmini ekler. QR'ın içinde sadece bina kodu vardır. */
async function qrEkle(bina) {
  return { id: bina.id, ad: bina.ad, kod: bina.kod, qr: await QRCode.toDataURL(bina.kod, { width: 400 }) };
}

export function binaRotalari(db) {
  const rota = Router();

  rota.post('/', async (istek, cevap) => {
    const ad = istek.body?.ad;
    if (typeof ad !== 'string' || !ad.trim()) {
      return cevap.status(400).json({ hata: 'Bina adı boş olamaz' });
    }

    let kod;
    do {
      kod = kodUret();
    } while (binaBul(db, kod));

    db.prepare('INSERT INTO binalar (ad, kod, olusturma_zamani) VALUES (?, ?, ?)').run(ad.trim(), kod, Date.now());
    cevap.status(201).json(await qrEkle(binaBul(db, kod)));
  });

  rota.get('/:kod', async (istek, cevap) => {
    const bina = binaBul(db, istek.params.kod);
    if (!bina) return cevap.status(404).json({ hata: 'Bina bulunamadı' });
    cevap.json(await qrEkle(bina));
  });

  return rota;
}
