// Gerçek kayıtları algılayıcıdan geçirip eşik seçimi için tablo yazar (A5).
// Çalıştırmak için: node kayitlari-incele.js
import { readdirSync, readFileSync } from 'node:fs';
import { algilayiciOlustur, sonSarsinti } from './src/index.js';

const KLASOR = new URL('./kayitlar/', import.meta.url);

function kaydiOku(ad) {
  const satirlar = readFileSync(new URL(ad, KLASOR), 'utf8').trim().split(/\r?\n/).slice(1);
  return satirlar.map((satir) => {
    const [zaman, x, y, z] = satir.split(',').map(Number);
    return { zaman, x, y, z };
  });
}

/** Bir kaydın en yüksek değerlerini, en uzun titreşimini ve sonucunu bulur */
function incele(ad) {
  const algilayici = algilayiciOlustur();
  const titresimler = [];
  let enYuksekTitresim = 0;
  let enYuksekOran = 0;
  let enUzunSure = 0;
  let alarm = false;

  for (const olcum of kaydiOku(ad)) {
    const { titresim, oran, sarsinti } = algilayici.olcumEkle(olcum);
    titresimler.push({ zaman: olcum.zaman, titresim });
    const son = sonSarsinti(titresimler);
    if (son) enUzunSure = Math.max(enUzunSure, son.bitis - son.baslangic);
    enYuksekTitresim = Math.max(enYuksekTitresim, titresim);
    enYuksekOran = Math.max(enYuksekOran, oran ?? 0);
    alarm ||= sarsinti;
  }

  return {
    'Kayıt': ad.replace('.csv', ''),
    'En yüksek titreşim (g)': enYuksekTitresim.toFixed(2),
    'En yüksek oran': enYuksekOran.toFixed(1),
    'En uzun titreşim (sn)': (enUzunSure / 1000).toFixed(1),
    'Alarm': alarm ? 'var' : 'yok',
  };
}

const dosyalar = readdirSync(KLASOR).filter((ad) => ad.endsWith('.csv')).sort();
console.table(dosyalar.map(incele));
