import { test } from 'node:test';
import assert from 'node:assert/strict';
import { algilayiciOlustur, AYARLAR } from '../src/index.js';

test('algılayıcı ölçüm kabul eder ve sonuç döndürür', () => {
  const sonuc = algilayiciOlustur().olcumEkle({ zaman: 0, x: 0, y: 0, z: 1 });
  assert.equal(typeof sonuc.sarsinti, 'boolean');
  assert.equal(typeof sonuc.sabit, 'boolean');
});

test('ölçüm hızı 50 Hz', () => {
  assert.equal(1000 / AYARLAR.olcumAraligiMs, 50);
});

// Kartını yaparken ilgili satırı gerçek teste çevir.
test.todo('A1: duran telefonda titreşim 0a yakın');
test.todo('A1: sakin veride oran düşük, sallamada yüksek');
test.todo('A2: hareketsiz veri sabit, hareketli veri sabit değil');
test.todo('A3: kısa darbe elenir, uzun sallama geçer');
test.todo('A5: sallama kayıtları yakalanır, diğer üç hareket elenir');
