import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  algilayiciOlustur,
  AYARLAR,
  sabitMi,
  staLtaOrani,
  titresimHesapla,
  yercekimiBul,
  yeterinceUzunMu,
} from '../src/index.js';

// Eşik A5'te seçilecek, testte geçici bir değer kullanıyoruz
const TEST_AYARLARI = { ...AYARLAR, titresimEsigi: 0.05 };

/**
 * Örnek ölçüm üretir. Gerçek telefondaki gibi küçük bir gürültü vardır ve
 * ölçüm aralığı tam 20 ms değildir, 18 ile 22 ms arasında değişir.
 * Yön verilmezse sallama yataydır.
 * @param {{sure: number, siddet: number}[]} bolumler sure ms, siddet g
 * @param {{x: number, y: number, z: number}} yon sallamanın yönü
 */
function ornekVeri(bolumler, yon = { x: 1, y: 0, z: 0 }) {
  const olcumler = [];
  let zaman = 0;
  let bolumSonu = 0;
  let i = 0;
  for (const { sure, siddet } of bolumler) {
    bolumSonu += sure;
    while (zaman < bolumSonu) {
      const gurultu = 0.004 * Math.sin(i * 1.7);
      // Saniyede 3 kez gidip gelen sallama
      const sallama = siddet * Math.sin((2 * Math.PI * 3 * zaman) / 1000);
      olcumler.push({
        zaman,
        x: yon.x * sallama,
        y: yon.y * sallama,
        z: 1 + yon.z * sallama + gurultu,
      });
      zaman += 18 + (i % 5);
      i += 1;
    }
  }
  return titresimleriBul(olcumler);
}

/** Her ölçümün titreşimini, o ana kadarki ölçümlere bakarak hesaplar */
function titresimleriBul(olcumler) {
  return olcumler.map((olcum, i) => ({
    zaman: olcum.zaman,
    titresim: titresimHesapla(olcum, yercekimiBul(olcumler.slice(0, i + 1))),
  }));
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
  // Telefon düz de dursa eğik de dursa sonuç değişmez
  for (const durus of [{ x: 0, y: 0, z: 1 }, { x: 0.6, y: 0, z: 0.8 }]) {
    const olcumler = [0, 20, 40].map((zaman) => ({ zaman, ...durus }));
    assert.ok(titresimHesapla(durus, yercekimiBul(olcumler)) < 0.001);
  }
});

test('A1: yatay ve dikey sallama aynı büyüklükte görünür', () => {
  const bolumler = [SAKIN, { sure: 2000, siddet: 0.2 }];
  const enBuyuk = (yon) => Math.max(...ornekVeri(bolumler, yon).map((o) => o.titresim));
  const yatay = enBuyuk({ x: 1, y: 0, z: 0 });
  const dikey = enBuyuk({ x: 0, y: 0, z: 1 });
  assert.ok(yatay > 0.18 && yatay < 0.23, `yatay: ${yatay}`);
  assert.ok(dikey > 0.18 && dikey < 0.23, `dikey: ${dikey}`);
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

test('A3: telefonun yönü değişince uzun sarsıntı sanılmaz', () => {
  // Telefon 11. saniyede düz dururken bir anda yan çevriliyor
  const olcumler = [];
  for (let zaman = 0; zaman <= 15000; zaman += 20) {
    const durus = zaman < 11000 ? { x: 0, z: 1 } : { x: 1, z: 0 };
    olcumler.push({ zaman, y: 0, ...durus });
  }
  const titresimler = titresimleriBul(olcumler);
  assert.equal(yeterinceUzunMu(titresimler, TEST_AYARLARI), false);
  assert.equal(sabitMi(titresimler), true);
});

test('A3: eşik seçilmeden karar verilmez', () => {
  const sallama = ornekVeri([SAKIN, { sure: 2000, siddet: 0.3 }]);
  assert.equal(yeterinceUzunMu(sallama, { ...AYARLAR, titresimEsigi: null }), false);
});

// Kartını yaparken ilgili satırı gerçek teste çevir.
test.todo('A5: sallama kayıtları yakalanır, diğer üç hareket elenir');
