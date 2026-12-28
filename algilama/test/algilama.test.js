import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aciBul } from '../src/yercekimi.js';
import {
  algilayiciOlustur,
  AYARLAR,
  sabitMi,
  staLtaOrani,
  titresimHesapla,
  yercekimiBul,
  yeterinceUzunMu,
} from '../src/index.js';

// Gerçek varsayılan eşiklerle çalışır; gerektiğinde test özel ayar kullanır.
const TEST_AYARLARI = { ...AYARLAR };

/**
 * Örnek ölçüm üretir. Gerçek telefondaki gibi küçük bir gürültü vardır ve
 * ölçüm aralığı tam 20 ms değildir, 18 ile 22 ms arasında değişir.
 * Yön verilmezse sallama yataydır.
 * @param {{sure: number, siddet: number}[]} bolumler sure ms, siddet g
 * @param {{x: number, y: number, z: number}} yon sallamanın yönü
 */
function ornekOlcumler(bolumler, yon = { x: 1, y: 0, z: 0 }) {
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
  return olcumler;
}

/** Aynı örneğin titreşimlerini verir */
function ornekVeri(bolumler, yon) {
  return titresimleriBul(ornekOlcumler(bolumler, yon));
}

/** Her ölçümün titreşimini, o ana kadarki ölçümlere bakarak hesaplar */
function titresimleriBul(olcumler) {
  return olcumler.map((olcum, i) => ({
    zaman: olcum.zaman,
    titresim: titresimHesapla(olcum, yercekimiBul(olcumler.slice(0, i + 1))),
  }));
}

const SAKIN = { sure: 11000, siddet: 0 };

/** Ölçümleri telefondaki gibi tek tek verir, her ölçümün sonucunu döndürür */
function algilayicidanGecir(olcumler, ayarlar = TEST_AYARLARI) {
  const algilayici = algilayiciOlustur(ayarlar);
  return olcumler.map((olcum) => ({ zaman: olcum.zaman, ...algilayici.olcumEkle(olcum) }));
}

const sarsintiVarMi = (sonuclar) => sonuclar.some((sonuc) => sonuc.sarsinti);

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

test('A6: masada duran telefon sallanınca sarsıntı bulunur', () => {
  const sonuclar = algilayicidanGecir(ornekOlcumler([SAKIN, { sure: 4000, siddet: 0.3 }]));
  const ilk = sonuclar.find((sonuc) => sonuc.sarsinti);
  assert.ok(ilk, 'sarsıntı bulunamadı');
  // Sallama 11. saniyede başlıyor, süre kontrolü yüzünden en erken ayarlardaki süre sonra haber verilir
  const gecikme = ilk.zaman - SAKIN.sure;
  assert.ok(gecikme >= TEST_AYARLARI.enAzSureMs && gecikme < TEST_AYARLARI.enAzSureMs + 500, `gecikme: ${gecikme} ms`);
});

test('A6: aynı milisaniyedeki iki ölçüm sarsıntıyı kesmez', () => {
  const olcumler = ornekOlcumler([SAKIN, { sure: 4000, siddet: 0.3 }]);
  // İlk alarmdan önce, sallamanın ortasında ikinci bir ölçüm aynı zamanda gelsin.
  const i = olcumler.findIndex((o) => o.zaman >= SAKIN.sure + 500);
  olcumler.splice(i + 1, 0, { ...olcumler[i] });
  const sonuclar = algilayicidanGecir(olcumler);
  assert.notEqual(sonuclar[i + 1].oran, null, 'ölçüm geçmişi sıfırlanmamalı');
  const ilk = sonuclar.find((sonuc) => sonuc.sarsinti);
  assert.ok(ilk, 'sarsıntı bulunamadı');
  const gecikme = ilk.zaman - SAKIN.sure;
  assert.ok(gecikme >= TEST_AYARLARI.enAzSureMs && gecikme < TEST_AYARLARI.enAzSureMs + 500, `gecikme: ${gecikme} ms`);
});

test('A6: 1,5 saniyeden kısa güçlü sallama alarm vermez', () => {
  const veri = ornekOlcumler([SAKIN, { sure: 1200, siddet: 0.3 }, { sure: 2000, siddet: 0 }]);
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri)), false);
});

test('A6: yerçekimi yön açısı doğru hesaplanır, sıfır vektör kabul edilmez', () => {
  const dik = { x: 0, y: 0, z: 1 };
  assert.equal(aciBul(dik, dik), 0);
  assert.equal(aciBul(dik, { x: 1, y: 0, z: 0 }), 90);
  assert.equal(aciBul(dik, { x: 0, y: 0, z: 0 }), null);
});

test('A6: 20 dereceyi aşan yön değişimi alarmı engeller', () => {
  const veri = (derece) => ornekOlcumler([SAKIN, { sure: 4000, siddet: 0.3 }])
    .map((o) => {
      const aci = o.zaman < SAKIN.sure ? 0 : derece * Math.PI / 180;
      return { zaman: o.zaman, x: Math.sin(aci), y: o.x, z: Math.cos(aci) };
    });
  // Aynı hareket yalnızca eğim denetimi nedeniyle elenmeli.
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri(19))), true);
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri(20))), true);
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri(21))), false);
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri(21), { ...TEST_AYARLARI, enFazlaAci: 180 })), true);
});

test('A6: eğik duran telefon yeni konumunda sabitse sallama algılanır', () => {
  const aci = Math.PI / 4;
  const veri = ornekOlcumler([SAKIN, { sure: 4000, siddet: 0.3 }])
    .map((o) => ({ zaman: o.zaman, x: Math.sin(aci), y: o.x, z: Math.cos(aci) }));
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri)), true);
});

test('A6: birkaç saniye hafif başlayıp güçlenen titreşim kaçırılmaz', () => {
  const hafif = { sure: 4000, siddet: 0.06 };
  const kuvvetli = { sure: 4000, siddet: 0.3 };
  const sonuclar = algilayicidanGecir(ornekOlcumler([SAKIN, hafif, kuvvetli]));
  const kuvvetliBaslangic = SAKIN.sure + hafif.sure;
  assert.equal(sonuclar.filter((s) => s.zaman < kuvvetliBaslangic).at(-1).sabit, true,
    'tabla üzerindeki düşük titreşim sabitlik eşiğinin altında kalmalı');
  const ilk = sonuclar.find((s) => s.sarsinti);
  assert.ok(ilk, 'güçlenen sarsıntı bulunamadı');
  const gecikme = ilk.zaman - kuvvetliBaslangic;
  assert.ok(gecikme >= TEST_AYARLARI.enAzSureMs && gecikme < TEST_AYARLARI.enAzSureMs + 500,
    `güçlenmeden sonra gecikme: ${gecikme} ms`);
});

test('A6: uzun veya kesintiye uğrayan hafif hareket sabitlik şartını aşamaz', () => {
  // Sabitlik ve güçlü titreşim eşiği arasındaki dar bantta 100 ms arayla
  // kısa darbeler üret; medyan yerçekimi değişmesin.
  const siddet = (TEST_AYARLARI.sabitlikEsigi + TEST_AYARLARI.titresimEsigi) / 2;
  function onculVeri(sure, ara) {
    const olcumler = [];
    const kuvvetliBaslangic = SAKIN.sure + sure + ara;
    for (let zaman = 0; zaman < kuvvetliBaslangic + 4000; zaman += 20) {
      let x = 0;
      if (zaman >= SAKIN.sure && zaman < SAKIN.sure + sure && zaman % 100 === 0) {
        x = siddet;
      } else if (zaman >= kuvvetliBaslangic) {
        x = 0.5 * Math.sin(2 * Math.PI * 3 * zaman / 1000);
      }
      olcumler.push({ zaman, x, y: 0, z: 1 });
    }
    return olcumler;
  }
  // Aynı kesintisiz öncül 6 saniyelik sınır içinde kabul edilmeli.
  assert.equal(sarsintiVarMi(algilayicidanGecir(onculVeri(4000, 0))), true);
  assert.equal(sarsintiVarMi(algilayicidanGecir(onculVeri(4000, 1000))), false);
  assert.equal(sarsintiVarMi(algilayicidanGecir(onculVeri(8000, 0))), false);
});

test('A6: sakin telefonda ve kısa darbede sarsıntı bulunmaz', () => {
  const sakin = { sure: 5000, siddet: 0 };
  assert.equal(sarsintiVarMi(algilayicidanGecir(ornekOlcumler([SAKIN, sakin]))), false);
  const darbe = ornekOlcumler([SAKIN, { sure: 200, siddet: 0.8 }, sakin]);
  assert.equal(sarsintiVarMi(algilayicidanGecir(darbe)), false);
});

test('A6: baştan beri hareket eden telefon elenir', () => {
  // Elde ya da cepte taşınırken hareket bir anda güçlense de öncesinde sabitlik yok
  const tasima = [{ sure: 12000, siddet: 0.12 }, { sure: 4000, siddet: 0.7 }];
  const sonuclar = algilayicidanGecir(ornekOlcumler(tasima));
  assert.ok(sonuclar.some((s) => s.oran >= TEST_AYARLARI.oranEsigi), 'oran eşiği aşılmalıydı');
  assert.equal(sarsintiVarMi(sonuclar), false);
});

test('A6: sert darbe eşiğini aşmayan kısa vurmanın ardından gelen sarsıntı kaçmaz', () => {
  const darbe = { sure: 200, siddet: 0.8 };
  const veri = [SAKIN, darbe, { sure: 1000, siddet: 0 }, { sure: 4000, siddet: 0.4 }];
  assert.equal(sarsintiVarMi(algilayicidanGecir(ornekOlcumler(veri))), true);
});

test('A6: eşikler seçilmeden sarsıntı bulunmaz', () => {
  const sallama = ornekOlcumler([SAKIN, { sure: 4000, siddet: 0.3 }]);
  for (const eksik of [{ oranEsigi: null }, { titresimEsigi: null }]) {
    const sonuclar = algilayicidanGecir(sallama, { ...TEST_AYARLARI, ...eksik });
    assert.equal(sarsintiVarMi(sonuclar), false);
  }
});

test('A6: telefonun saati geri alınırsa algılama baştan başlar', () => {
  const algilayici = algilayiciOlustur(TEST_AYARLARI);
  const ilkVeri = ornekOlcumler([SAKIN]).map((o) => ({ ...o, zaman: o.zaman + 3600000 }));
  for (const olcum of ilkVeri) algilayici.olcumEkle(olcum);

  const sonuclar = ornekOlcumler([SAKIN, { sure: 4000, siddet: 0.3 }]).map((olcum) =>
    algilayici.olcumEkle(olcum),
  );
  assert.equal(sonuclar[0].oran, null);
  assert.equal(sarsintiVarMi(sonuclar), true);
});

test('A6: bitmiş sarsıntı eşik altındaki yeni hareketle tekrar algılanmaz', () => {
  const algilayici = algilayiciOlustur(TEST_AYARLARI);
  let ilkSarsinti = false;
  let sonOranEsigiAsildi = false;
  let yenidenSarsinti = false;
  for (let zaman = 0; zaman < 25000; zaman += 20) {
    const siddet = zaman >= 11000 && zaman < 13000 ? 0.12 :
      zaman >= 21000 && zaman < 23000 ? 0.06 : 0;
    const x = siddet * Math.sin(2 * Math.PI * 3 * zaman / 1000);
    const sonuc = algilayici.olcumEkle({ zaman, x, y: 0, z: 1 });
    if (zaman < 21000) ilkSarsinti ||= sonuc.sarsinti;
    else {
      assert.ok(sonuc.titresim <= TEST_AYARLARI.titresimEsigi);
      sonOranEsigiAsildi ||= sonuc.oran >= TEST_AYARLARI.oranEsigi;
      yenidenSarsinti ||= sonuc.sarsinti;
    }
  }
  assert.equal(ilkSarsinti, true);
  assert.equal(sonOranEsigiAsildi, true);
  assert.equal(yenidenSarsinti, false);
});

test('A6: uzun ölçüm aralığından sonra eski veriler kullanılmaz', () => {
  const algilayici = algilayiciOlustur(TEST_AYARLARI);
  for (const zaman of [0, 20, 40]) {
    algilayici.olcumEkle({ zaman, x: 0, y: 0, z: 1 });
  }
  const sonuc = algilayici.olcumEkle({ zaman: 10000, x: 0, y: 0, z: 1 });
  assert.deepEqual(sonuc, { sabit: false, titresim: 0, oran: null, sarsinti: false });
  const devam = ornekOlcumler([SAKIN, { sure: 4000, siddet: 0.3 }])
    .map((o) => algilayici.olcumEkle({ ...o, zaman: o.zaman + 10020 }));
  assert.equal(sarsintiVarMi(devam), true);
});

test('A6: geçersiz ölçüm geçmişi sıfırlar ve NaN üretmez', () => {
  const algilayici = algilayiciOlustur(TEST_AYARLARI);
  for (const olcum of ornekOlcumler([SAKIN])) algilayici.olcumEkle(olcum);
  const sonuc = algilayici.olcumEkle({ zaman: 11020, x: NaN, y: 0, z: 1 });
  assert.deepEqual(sonuc, { sabit: false, titresim: 0, oran: null, sarsinti: false });
  const sonra = algilayici.olcumEkle({ zaman: 11040, x: 0, y: 0, z: 1 });
  assert.equal(sonra.oran, null);
  assert.equal(sonra.sabit, false);
});

test('A6: yeniden sabit kalan telefon ikinci gerçek sarsıntıyı algılar', () => {
  const sonuclar = algilayicidanGecir(ornekOlcumler([
    SAKIN, { sure: 2000, siddet: 0.3 }, { sure: 6000, siddet: 0 },
    { sure: 4000, siddet: 0.4 },
  ]));
  assert.ok(sonuclar.some((s) => s.zaman < 13000 && s.sarsinti));
  assert.ok(sonuclar.some((s) => s.zaman >= 19000 && s.sarsinti));
});

test('A5: 2 g üzerindeki art arda darbeler 1,5 saniyeyi aşsa da alarm vermez', () => {
  const veri = [];
  for (let zaman = 0; zaman < 18000; zaman += 20) {
    // İki saniye boyunca 200 ms aralıkla sert vuruş.
    const x = zaman >= 11000 && zaman < 13000 && zaman % 200 === 0 ? 3.5 : 0;
    veri.push({ zaman, x, y: 0, z: 1 });
  }
  // Engellerin olmadığı aynı akış gerçekten yanlış alarm üretebilmelidir.
  const engelsiz = { ...TEST_AYARLARI, darbeEsigi: Infinity, enAzSureklilik: 0 };
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri, engelsiz)), true);
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri)), false);
});

test('A5: sert darbe alarmı tam 3 saniye boyunca engeller, sonra koşullar sağlanırsa izin verir', () => {
  const darbeZamani = 11000;
  const veri = [];
  for (let zaman = 0; zaman < 18000; zaman += 20) {
    const x = zaman === darbeZamani ? 3.5 :
      zaman > darbeZamani && zaman < 16000 ? 0.75 * Math.sin(2 * Math.PI * 3 * zaman / 1000) : 0;
    veri.push({ zaman, x, y: 0, z: 1 });
  }
  const sonuclar = algilayicidanGecir(veri);
  const sinir = darbeZamani + TEST_AYARLARI.darbeSuresiMs;
  assert.equal(sarsintiVarMi(sonuclar.filter((s) => s.zaman <= sinir)), false);
  assert.equal(sonuclar.find((s) => s.sarsinti)?.zaman, sinir + 20);
});

test('A5: tam 2 g sert darbe olarak sayılmaz', () => {
  const veri = [];
  for (let zaman = 0; zaman < 18000; zaman += 20) {
    const x = zaman === 11000 ? 2 :
      zaman > 11000 && zaman < 16000 ? 0.75 * Math.sin(2 * Math.PI * 3 * zaman / 1000) : 0;
    veri.push({ zaman, x, y: 0, z: 1 });
  }
  const ilk = algilayicidanGecir(veri).find((s) => s.sarsinti);
  assert.ok(ilk, 'eşit darbe eşiği alarmı engellememeli');
  assert.ok(ilk.zaman >= 11000 + TEST_AYARLARI.enAzSureMs &&
    ilk.zaman < 11000 + TEST_AYARLARI.darbeSuresiMs);
});

test('A7: 2 g altında kalan art arda vuruşlar alarm vermez', () => {
  const veri = [];
  for (let zaman = 0; zaman < 18000; zaman += 20) {
    // Üç saniye boyunca 200 ms aralıkla 1 g'lik vuruş, sert darbe kuralına takılmaz.
    const x = zaman >= 11000 && zaman < 14000 && zaman % 200 === 0 ? 1 : 0;
    veri.push({ zaman, x, y: 0, z: 1 });
  }
  // Süreklilik kuralı olmasa aynı akış alarm veriyor.
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri, { ...TEST_AYARLARI, enAzSureklilik: 0 })), true);
  assert.equal(sarsintiVarMi(algilayicidanGecir(veri)), false);
});

test('A7: sallama sürdükçe sonuç sarsıntı olarak kalır, durunca biter', () => {
  const sonuclar = algilayicidanGecir(ornekOlcumler([
    SAKIN, { sure: 8000, siddet: 0.3 }, { sure: 5000, siddet: 0 },
  ]));
  const ilk = sonuclar.findIndex((s) => s.sarsinti);
  const sallanirken = sonuclar.slice(ilk).filter((s) => s.zaman < 19000);
  // Bu sürede oran 3'ün altına iniyor ama titreşim kesilmediği için karar değişmiyor.
  assert.ok(sallanirken.some((s) => s.oran < TEST_AYARLARI.oranEsigi));
  assert.ok(sallanirken.every((s) => s.sarsinti));
  assert.equal(sarsintiVarMi(sonuclar.filter((s) => s.zaman > 21000)), false);
});
