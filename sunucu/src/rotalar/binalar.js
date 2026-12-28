import { randomInt } from 'node:crypto';
import { Router } from 'express';
import QRCode from 'qrcode';
import { AYARLAR } from '../ayarlar.js';
import { ayariYolla } from '../servisler/canliBaglanti.js';
import { binaBul } from '../veritabani.js';

// Elle yazarken karışan 0/O ve 1/I yok
const HARFLER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const KOD_UZUNLUGU = 6;

function kodUret() {
  return Array.from({ length: KOD_UZUNLUGU }, () => HARFLER[randomInt(HARFLER.length)]).join('');
}

function aralikta(deger, { enAz, enCok }) {
  return deger >= enAz && deger <= enCok;
}

function yaz(sayi) {
  return sayi.toFixed(2).replace('.', ',');
}

/** Cevaba QR resmini ekler. QR'ın içinde sadece bina kodu vardır. */
async function qrEkle(bina) {
  return { ...bina, qr: await QRCode.toDataURL(bina.kod, { width: 400 }) };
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

  // Yönetici binanın ayarlarını değiştirir, yalnızca gönderilen alanlar değişir (S8)
  rota.patch('/:kod', async (istek, cevap) => {
    const bina = binaBul(db, istek.params.kod);
    if (!bina) return cevap.status(404).json({ hata: 'Bina bulunamadı' });

    const { alarmBeklemeSn, esikG } = istek.body ?? {};
    if (alarmBeklemeSn === undefined && esikG === undefined) {
      return cevap.status(400).json({ hata: 'Değişecek ayar gönderilmedi' });
    }
    if (alarmBeklemeSn !== undefined && !(Number.isInteger(alarmBeklemeSn) && aralikta(alarmBeklemeSn, AYARLAR.alarmBeklemeSn))) {
      const { enAz, enCok } = AYARLAR.alarmBeklemeSn;
      return cevap.status(400).json({ hata: `Bekleme süresi ${enAz} ile ${enCok} saniye arasında tam sayı olmalı` });
    }
    if (esikG !== undefined && !(Number.isFinite(esikG) && aralikta(esikG, AYARLAR.esikG))) {
      const { enAz, enCok } = AYARLAR.esikG;
      return cevap.status(400).json({ hata: `Eşik ${yaz(enAz)} ile ${yaz(enCok)} g arasında bir sayı olmalı` });
    }

    db.prepare('UPDATE binalar SET alarm_bekleme_sn = ?, esik_g = ?, ayar_zamani = ? WHERE id = ?').run(
      alarmBeklemeSn ?? bina.alarmBeklemeSn,
      esikG ?? bina.esikG,
      Math.max(Date.now(), bina.ayarZamani + 1), // her değişiklikte büyür, telefon eski cevabı ayırt eder
      bina.id,
    );
    ayariYolla(db, bina.id);
    cevap.json(await qrEkle(binaBul(db, bina.kod)));
  });

  return rota;
}
