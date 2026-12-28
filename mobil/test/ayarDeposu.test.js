import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ayarDeposuKur } from '../src/ayarDeposu.js';

const ayar = (ayarZamani, esikG, alarmBeklemeSn = 15) => ({ ayarZamani, esikG, alarmBeklemeSn });

function depoKur(kod = 'BEAT26') {
  const depo = ayarDeposuKur();
  depo.binaSec(kod);
  return depo;
}

test('gecikmiş GET cevabı, arada canlı bağlantıdan gelen yeni eşiği ezmez', () => {
  const depo = depoKur();
  depo.uygula('BEAT26', ayar(2, 0.12)); // canlı mesaj
  depo.uygula('BEAT26', ayar(1, 0.08)); // önce başlamış GET
  assert.equal(depo.getir().esikG, 0.12);
});

test('bina değişince eski binanın ayarı silinir, geç gelen cevabı uygulanmaz', () => {
  const depo = depoKur('ESKI22');
  depo.uygula('ESKI22', ayar(9, 0.3));
  depo.binaSec('YENI33');
  assert.equal(depo.getir().esikG, null);
  depo.uygula('ESKI22', ayar(10, 0.3));
  assert.equal(depo.getir().esikG, null);
  // Yeni binanın ayarı daha eski tarihli olsa da geçerlidir
  depo.uygula('YENI33', ayar(1, 0.1));
  assert.equal(depo.getir().esikG, 0.1);
});

test('yeniden bağlanınca gelen ayar, kopmadan önce başlamış GET ile geri dönmez', () => {
  const depo = depoKur();
  depo.uygula('BEAT26', ayar(1, 0.08));
  depo.uygula('BEAT26', ayar(3, 0.15, 30)); // sunucu "baglan" kabul edilince yollar
  depo.uygula('BEAT26', ayar(1, 0.08));
  assert.deepEqual(depo.getir(), { esikG: 0.15, alarmBeklemeSn: 30 });
  depo.uygula('BEAT26', ayar(4, 0.1));
  assert.equal(depo.getir().esikG, 0.1);
});

test('kaydetme cevabından önce başka yönetici değiştirdiyse onun değeri kalır', () => {
  const depo = depoKur();
  depo.uygula('BEAT26', ayar(6, 0.25)); // öteki yöneticinin değişikliği
  depo.uygula('BEAT26', ayar(5, 0.1)); // bizim kaydetme cevabımız
  assert.equal(depo.getir().esikG, 0.25);
});

test('ayarları bilmeyen eski sunucunun cevabı uygulanmaz', () => {
  const depo = depoKur();
  depo.uygula('BEAT26', { ad: 'Demo Binası', kod: 'BEAT26' });
  assert.deepEqual(depo.getir(), { esikG: null, alarmBeklemeSn: null });
});

test('ekran yalnızca değer değişince yenilenir', () => {
  const depo = depoKur();
  let sayi = 0;
  const birak = depo.dinle(() => (sayi += 1));
  depo.uygula('BEAT26', ayar(1, 0.08));
  depo.uygula('BEAT26', ayar(1, 0.08));
  assert.equal(sayi, 1);
  birak();
  depo.uygula('BEAT26', ayar(2, 0.1));
  assert.equal(sayi, 1);
});
