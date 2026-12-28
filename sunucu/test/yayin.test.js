import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { veritabaniAc } from '../src/veritabani.js';
import { uygulamaOlustur } from '../src/uygulama.js';
import { demoBinasiOlustur } from '../src/servisler/demoBinasi.js';
import { uyanikTut } from '../src/servisler/uyanikTut.js';

/** Boş veritabanıyla sunucu açar, yeniden başlayan Render sunucusu gibi. */
async function sunucuAc() {
  const db = veritabaniAc(':memory:');
  demoBinasiOlustur(db);
  const sunucu = createServer(uygulamaOlustur(db)).listen(0);
  await once(sunucu, 'listening');
  return { db, sunucu, adres: `http://localhost:${sunucu.address().port}` };
}

test('S12: demo binası bir kez oluşur, sunucu sıfırlansa da kod ve QR aynı kalır', async () => {
  const oku = async () => {
    const { db, sunucu, adres } = await sunucuAc();
    demoBinasiOlustur(db); // ikinci çağrı yeni bina açmamalı
    assert.equal(db.prepare('SELECT COUNT(*) AS adet FROM binalar').get().adet, 1);
    const bina = await (await fetch(`${adres}/binalar/BEAT26`)).json();
    sunucu.closeAllConnections();
    sunucu.close();
    return bina;
  };
  const ilk = await oku();
  assert.equal(ilk.ad, 'Demo Binası');
  assert.match(ilk.qr, /^data:image\/png;base64,/);
  const ikinci = await oku();
  assert.deepEqual({ ...ikinci, ayarZamani: null }, { ...ilk, ayarZamani: null });
  assert.ok(ikinci.ayarZamani >= ilk.ayarZamani); // telefonlar yeni sunucunun ayarını eski sanmasın
});

test('S12: sunucu düzenli olarak kendi /saglik adresine istek atar', async () => {
  const istekler = [];
  const sunucu = createServer((istek, cevap) => {
    istekler.push(istek.url);
    if (istekler.length === 1) return istek.socket.destroy(); // İlk istek kopsa da devam etmeli
    cevap.end('{}');
  }).listen(0);
  await once(sunucu, 'listening');

  const zamanlayici = uyanikTut(`http://localhost:${sunucu.address().port}`, 20);
  const bitis = Date.now() + 2000;
  while (istekler.length < 3 && Date.now() < bitis) await new Promise((tamam) => setTimeout(tamam, 10));
  clearInterval(zamanlayici);
  sunucu.closeAllConnections();
  sunucu.close();

  assert.ok(istekler.length >= 3);
  assert.ok(istekler.every((yol) => yol === '/saglik'));
});

test('S12: bilgisayarda çalışırken istek atılmaz', () => {
  assert.equal(uyanikTut(undefined), null);
});
