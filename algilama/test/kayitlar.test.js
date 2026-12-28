import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { algilayiciOlustur, AYARLAR, yercekimiBul } from '../src/index.js';

// A4'te toplanan gerçek kayıtları telefondaki gibi ölçüm ölçüm algılayıcıya verir.
// Dosya adı "sallama" ile başlıyorsa sarsıntı beklenir, diğerlerinde beklenmez.
const KLASOR = new URL('../kayitlar/', import.meta.url);
const dosyalar = readdirSync(KLASOR).filter((ad) => ad.endsWith('.csv'));
const esiklerSecildi = AYARLAR.oranEsigi !== null && AYARLAR.titresimEsigi !== null;

function kaydiOku(ad) {
  const [baslik, ...satirlar] = readFileSync(new URL(ad, KLASOR), 'utf8').trim().split(/\r?\n/);
  assert.equal(baslik, 'zaman,x,y,z', `${ad} dosyasının ilk satırı yanlış`);
  assert.ok(satirlar.length > 0, `${ad}: kayıt boş`);
  let oncekiZaman = null;
  return satirlar.map((satir, i) => {
    const alanlar = satir.split(',');
    const satirNo = i + 2;
    assert.equal(alanlar.length, 4, `${ad}:${satirNo} hatalı sütun sayısı`);
    assert.ok(alanlar.every((alan) => alan.trim() !== ''), `${ad}:${satirNo} boş değer`);
    const [zaman, x, y, z] = alanlar.map(Number);
    assert.ok([zaman, x, y, z].every(Number.isFinite), `${ad}:${satirNo} geçersiz ölçüm`);
    assert.ok(oncekiZaman === null || zaman >= oncekiZaman, `${ad}:${satirNo} zaman geriye gidiyor`);
    oncekiZaman = zaman;
    return { zaman, x, y, z };
  });
}

/** Kaydın yerçekimini aynı bırakıp hareketini küçültür, hafif hareketi denemek için */
function hafiflet(olcumler, kat) {
  let pencere = [];
  return olcumler.map((olcum) => {
    pencere = [...pencere, olcum].filter((o) => o.zaman >= olcum.zaman - AYARLAR.yercekimiSuresiMs);
    const g = yercekimiBul(pencere);
    const kucult = (eksen) => g[eksen] + kat * (olcum[eksen] - g[eksen]);
    return { zaman: olcum.zaman, x: kucult('x'), y: kucult('y'), z: kucult('z') };
  });
}

if (dosyalar.length === 0) {
  test('A6: gerçek kayıtlar', { skip: 'kayitlar/ klasöründe henüz kayıt yok (A4)' }, () => {});
}

for (const ad of dosyalar) {
  const beklenen = ad.startsWith('sallama');
  const skip = esiklerSecildi ? false : 'eşikler henüz seçilmedi (A5)';
  test(`A6: ${ad} için sarsıntı ${beklenen ? 'bulunur' : 'bulunmaz'}`, { skip }, () => {
    const algilayici = algilayiciOlustur();
    const bulundu = kaydiOku(ad).map((olcum) => algilayici.olcumEkle(olcum).sarsinti);
    assert.equal(bulundu.includes(true), beklenen);
  });
}

// Hafifletilmiş kayıtlar gerçek denemenin yerini tutmaz. 1. turdaki iki hatayı
// (hafif sallamanın kaçması, vurmanın alarm vermesi) burada tekrar görebilmek için var.
for (const ad of dosyalar.filter((d) => /^(sallama|vurma)/.test(d))) {
  const beklenen = ad.startsWith('sallama');
  test(`A7: ${ad} yarıdan hafifken de sarsıntı ${beklenen ? 'bulunur' : 'bulunmaz'}`, () => {
    for (const kat of beklenen ? [0.5, 0.4] : [0.5, 0.4, 0.25, 0.15]) {
      const algilayici = algilayiciOlustur();
      const bulundu = hafiflet(kaydiOku(ad), kat).some((olcum) => algilayici.olcumEkle(olcum).sarsinti);
      assert.equal(bulundu, beklenen, `kat ${kat}`);
    }
  });
}

// Sonuçlar yukarıda dosya dosya kontrol edilir, burada kayıt sayısına bakılır.
test('A5: dört hareketin her birinden en az 5 kayıt var', () => {
  for (const hareket of ['sallama', 'vurma', 'dusurme', 'yurume']) {
    const sayi = dosyalar.filter((ad) => ad.startsWith(`${hareket}-`)).length;
    assert.ok(sayi >= 5, `${hareket}: ${sayi} kayıt var`);
  }
});
