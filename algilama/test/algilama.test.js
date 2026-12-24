import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  algilayiciOlustur,
  AYARLAR,
  sabitMi,
  staLtaOrani,
  titresimHesapla,
  yeterinceUzunMu,
} from '../src/index.js';

// Eşik A5'te seçilecek, testte geçici bir değer kullanıyoruz
const TEST_AYARLARI = { ...AYARLAR, titresimEsigi: 0.05 };

/**
 * Örnek ölçüm üretir. Gerçek telefondaki gibi küçük bir gürültü vardır ve
 * ölçüm aralığı tam 20 ms değildir, 18 ile 22 ms arasında değişir.
 * @param {{sure: number, siddet: number}[]} bolumler sure ms, siddet g
 */
function ornekVeri(bolumler) {
  const titresimler = [];
  let zaman = 0;
  let bolumSonu = 0;
  let i = 0;
  for (const { sure, siddet } of bolumler) {
    bolumSonu += sure;
    while (zaman < bolumSonu) {
      const gurultu = 0.004 * Math.sin(i * 1.7);
      // Saniyede 3 kez gidip gelen sallama
      const sallama = siddet * Math.sin((2 * Math.PI * 3 * zaman) / 1000);
      const olcum = { x: sallama / 2, y: 0, z: 1 + sallama + gurultu };
      titresimler.push({ zaman, titresim: titresimHesapla(olcum) });
      zaman += 18 + (i % 5);
      i += 1;
    }
  }
  return titresimler;
}

const SAKIN = { sure: 11000, siddet: 0 };

test('algılayıcı ölçüm kabul eder ve sonuç döndürür', () => {
  const sonuc = algilayiciOlustur().olcumEkle({ zaman: 0, x: 0, y: 0, z: 1 });
  assert.equal(typeof sonuc.sarsinti, 'boolean');
  assert.equal(typeof sonuc.sabit, 'boolean');
});

test('ölçüm hızı 50 Hz', () => {
  assert.equal(1000 / AYARLAR.olcumAraligiMs, 50);
});

test('A1: duran telefonda titreşim 0a yakın', () => {
  assert.ok(titresimHesapla({ x: 0, y: 0, z: 1 }) < 0.001);
  // Telefon eğik dursa da sonuç değişmez
  assert.ok(titresimHesapla({ x: 0.6, y: 0, z: 0.8 }) < 0.001);
  assert.ok(Math.abs(titresimHesapla({ x: 0, y: 0, z: 1.3 }) - 0.3) < 0.001);
});

test('A1: sakin veride oran düşük, sallamada yüksek', () => {
  const sakinOran = staLtaOrani(ornekVeri([SAKIN]));
  const sallamaOrani = staLtaOrani(ornekVeri([SAKIN, { sure: 2000, siddet: 0.3 }]));
  assert.ok(sakinOran > 0.8 && sakinOran < 1.2, `sakin oran: ${sakinOran}`);
  assert.ok(sallamaOrani > 4, `sallama oranı: ${sallamaOrani}`);
});

test('A1: 10 saniyelik veri dolmadan oran hesaplanmaz', () => {
  assert.equal(staLtaOrani([]), null);
  assert.equal(staLtaOrani(ornekVeri([{ sure: 9000, siddet: 0 }])), null);
});

test('A1: hiç titreşim yokken sıfıra bölme olmaz', () => {
  const sifirlar = [0, 5000, 10000].map((zaman) => ({ zaman, titresim: 0 }));
  assert.equal(staLtaOrani(sifirlar), 0);
});

test('A2: hareketsiz veri sabit, hareketli veri sabit değil', () => {
  assert.equal(sabitMi(ornekVeri([SAKIN])), true);
  assert.equal(sabitMi(ornekVeri([{ sure: 5000, siddet: 0.3 }])), false);
  // Hareket bittikten 1 saniye sonra hâlâ sabit değil, 4 saniye sonra sabit
  const hareket = { sure: 2000, siddet: 0.3 };
  assert.equal(sabitMi(ornekVeri([SAKIN, hareket, { sure: 1000, siddet: 0 }])), false);
  assert.equal(sabitMi(ornekVeri([SAKIN, hareket, { sure: 4000, siddet: 0 }])), true);
});

test('A2: yeterli süre veri yoksa sabit sayılmaz', () => {
  assert.equal(sabitMi([]), false);
  assert.equal(sabitMi(ornekVeri([{ sure: 2000, siddet: 0 }])), false);
});

test('A3: kısa darbe elenir, uzun sallama geçer', () => {
  const darbe = ornekVeri([SAKIN, { sure: 200, siddet: 0.8 }, { sure: 500, siddet: 0 }]);
  const sallama = ornekVeri([SAKIN, { sure: 2000, siddet: 0.3 }]);
  assert.equal(yeterinceUzunMu(darbe, TEST_AYARLARI), false);
  assert.equal(yeterinceUzunMu(sallama, TEST_AYARLARI), true);
  // Darbe oranı yine de yükseltir, bu yüzden süreyi orandan ölçmüyoruz
  assert.ok(staLtaOrani(darbe) > 4);
});

test('A3: aralıklı iki darbe tek sarsıntı sayılmaz', () => {
  const darbe = { sure: 200, siddet: 0.8 };
  const veri = ornekVeri([SAKIN, darbe, { sure: 1500, siddet: 0 }, darbe]);
  assert.equal(yeterinceUzunMu(veri, TEST_AYARLARI), false);
});

test('A3: eşik seçilmeden karar verilmez', () => {
  const sallama = ornekVeri([SAKIN, { sure: 2000, siddet: 0.3 }]);
  assert.equal(yeterinceUzunMu(sallama, { ...AYARLAR, titresimEsigi: null }), false);
});

// Kartını yaparken ilgili satırı gerçek teste çevir.
test.todo('A5: sallama kayıtları yakalanır, diğer üç hareket elenir');
