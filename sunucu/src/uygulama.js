import express from 'express';
import { binaRotalari } from './rotalar/binalar.js';
import { telefonRotalari } from './rotalar/telefonlar.js';
import { sarsintiRotalari } from './rotalar/sarsintilar.js';
import { yoneticiRotalari } from './rotalar/yonetici.js';
import { ntfyRotasi } from './servisler/ntfyAkisi.js';

export function uygulamaOlustur(db) {
  const uygulama = express();
  uygulama.use(express.json());

  uygulama.get('/saglik', (istek, cevap) => {
    cevap.json({ durum: 'çalışıyor', zaman: Date.now() });
  });

  uygulama.use('/binalar', binaRotalari(db));
  uygulama.use('/binalar', yoneticiRotalari(db));
  uygulama.use('/telefonlar', telefonRotalari(db));
  uygulama.use('/sarsintilar', sarsintiRotalari(db));

  uygulama.use(ntfyRotasi(db));

  uygulama.use((istek, cevap) => {
    cevap.status(404).json({ hata: 'Böyle bir adres yok' });
  });

  // Hatalar da JSON döner. Express bu fonksiyonu dört parametresinden tanır.
  uygulama.use((hata, istek, cevap, sonraki) => {
    const kod = hata.status ?? 500;
    if (kod >= 500) console.error(hata);
    cevap.status(kod).json({ hata: kod < 500 ? 'İstek okunamadı' : 'Sunucu hatası' });
  });

  return uygulama;
}
