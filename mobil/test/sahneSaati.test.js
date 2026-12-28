import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sahneSaatiKur } from '../src/sahneSaati.js';

test('video hiç açılmazsa resimler saatle döner', () => {
  const oku = sahneSaatiKur(0);
  assert.deepEqual(oku({ videoSaniyesi: 0 }, 3000), { saniye: 3, videoAkiyor: false });
});

test('video akarken videonun süresi kullanılır, başa sarınca da görünür kalır', () => {
  const oku = sahneSaatiKur(0);
  assert.deepEqual(oku({ videoSaniyesi: 15.9 }, 1000), { saniye: 15.9, videoAkiyor: true });
  assert.deepEqual(oku({ videoSaniyesi: 0.02 }, 1100), { saniye: 0.02, videoAkiyor: true });
});

test('video akarken durursa resimlere kaldığı yerden geçilir', () => {
  const oku = sahneSaatiKur(0);
  oku({ videoSaniyesi: 5 }, 1000);
  assert.deepEqual(oku({ videoSaniyesi: 5 }, 1400), { saniye: 5, videoAkiyor: true });
  assert.equal(oku({ videoSaniyesi: 5 }, 1500).videoAkiyor, false);
  assert.deepEqual(oku({ videoSaniyesi: 5 }, 3400), { saniye: 7, videoAkiyor: false });
});

test('video hata verirse resimler hemen görünür', () => {
  const oku = sahneSaatiKur(0);
  oku({ videoSaniyesi: 5 }, 1000);
  assert.equal(oku({ videoSaniyesi: 5.1, hata: true }, 1100).videoAkiyor, false);
});

test('arka plandan dönünce önce resim, video yeniden akınca video görünür', () => {
  const oku = sahneSaatiKur(0);
  oku({ videoSaniyesi: 5 }, 1000);
  assert.equal(oku({ videoSaniyesi: 5 }, 31000).videoAkiyor, false);
  assert.deepEqual(oku({ videoSaniyesi: 5.1 }, 31100), { saniye: 5.1, videoAkiyor: true });
});
