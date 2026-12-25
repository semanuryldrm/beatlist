// Algılayıcıyı telefon olmadan dener. Çalıştırmak için: node ornek.js
import { algilayiciOlustur, AYARLAR } from './src/index.js';

// Buradaki eşikler yalnızca örnek içindir, gerçek değerler A5'te kayıtlara göre seçilir
const ORNEK_AYARLARI = { ...AYARLAR, oranEsigi: 3, titresimEsigi: 0.05 };

/** 11 saniye duran, sonra verilen süre kadar yatay sallanan telefonu dener */
function dene(ad, hareketSuresiMs, siddet) {
  const algilayici = algilayiciOlustur(ORNEK_AYARLARI);
  for (let zaman = 0; zaman < 18000; zaman += AYARLAR.olcumAraligiMs) {
    const hareketli = zaman >= 11000 && zaman < 11000 + hareketSuresiMs;
    const x = hareketli ? siddet * Math.sin((2 * Math.PI * 3 * zaman) / 1000) : 0;
    const sonuc = algilayici.olcumEkle({ zaman, x, y: 0, z: 1 });
    if (sonuc.sarsinti) {
      console.log(`${ad}: SARSINTI, hareket başladıktan ${zaman - 11000} ms sonra bulundu`);
      return;
    }
  }
  console.log(`${ad}: sarsıntı yok`);
}

dene('Sallama (4 sn)', 4000, 0.3);
dene('Vurma (0,2 sn)', 200, 0.8);
