import { Router } from 'express';
import { binaBul } from '../veritabani.js';

const YOKLAMA_ARALIGI_MS = 45_000; // ntfy uygulaması 77 saniye ses çıkmazsa yeniden bağlanır
const TEKRAR_SURESI_MS = 60_000; // Alarm sırasında kopan telefon bu sürede dönerse alarmı yine alır

// binaId -> açık ntfy bağlantıları
const dinleyenler = new Map();

/**
 * BeatList kapalıyken Android'e uyarı: ücretsiz ntfy uygulaması bina koduna abone olur ve sunucumuza bağlı kalır.
 * ntfy.sh kullanılmaz, onun günlük sınırı ortak ağlarda doluyor. Biçim: https://docs.ntfy.sh/subscribe/api/
 */
export function ntfyRotasi(db, yoklamaAraligiMs = YOKLAMA_ARALIGI_MS) {
  const rota = Router();

  rota.get('/:kod/json', (istek, cevap) => {
    const konu = istek.params.kod;
    const bina = binaBul(db, konu);
    if (!bina) return cevap.status(404).json({ hata: 'Bina bulunamadı' });

    // no-transform: aradaki ağ satırları sıkıştırmak için bekletmesin
    cevap.set({
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    });
    const yaz = (mesaj) => cevap.write(`${JSON.stringify({ topic: konu, ...mesaj })}\n`);

    const tekSefer = istek.query.poll === '1';
    if (!tekSefer) yaz(olay('open'));

    const { zaman } = db.prepare('SELECT MAX(karar_zamani) AS zaman FROM alarmlar WHERE bina_id = ?').get(bina.id);
    const yeni = zaman !== null && Date.now() - zaman < TEKRAR_SURESI_MS && String(zaman) !== istek.query.since;
    if (yeni) yaz(alarmMesaji(zaman));
    if (tekSefer) return cevap.end();

    if (!dinleyenler.has(bina.id)) dinleyenler.set(bina.id, new Set());
    const baglantilar = dinleyenler.get(bina.id).add(yaz);
    const yoklama = setInterval(() => yaz(olay('keepalive')), yoklamaAraligiMs);
    cevap.on('error', () => {});
    cevap.on('close', () => {
      clearInterval(yoklama);
      baglantilar.delete(yaz);
    });
  });

  return rota;
}

/** Alarmı o binayı ntfy uygulamasından dinleyen telefonlara yollar. */
export function ntfyYolla(binaId, alarm) {
  for (const yaz of dinleyenler.get(binaId) ?? []) yaz(alarmMesaji(alarm.kararZamani));
}

function olay(event) {
  return { id: `${event}-${Date.now()}`, time: Math.floor(Date.now() / 1000), event };
}

function alarmMesaji(kararZamani) {
  return {
    id: String(kararZamani), // Aynı alarm iki kez gelirse uygulama ikincisini göstermez
    time: Math.floor(kararZamani / 1000),
    event: 'message',
    title: 'DEPREM UYARISI',
    message: 'Çök, kapan, tutun',
    priority: 5, // En yüksek. ntfy'de "uyarmaya devam et" açıksa kapatılana kadar çalar
    tags: ['rotating_light'],
  };
}
