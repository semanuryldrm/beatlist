import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { WebSocket } from 'ws';
import { veritabaniAc } from '../src/veritabani.js';
import { uygulamaOlustur } from '../src/uygulama.js';
import { canliBaglantiKur } from '../src/servisler/canliBaglanti.js';

let db, sunucu, wss, adres;

before(async () => {
  db = veritabaniAc(':memory:');
  sunucu = createServer(uygulamaOlustur(db));
  wss = canliBaglantiKur(sunucu, db);
  await new Promise((hazir) => sunucu.listen(0, hazir));
  adres = `localhost:${sunucu.address().port}`;
});

after(() => {
  wss.close();
  sunucu.close();
  db.close();
});

test('sunucu cevap verir', async () => {
  const cevap = await fetch(`http://${adres}/saglik`);
  assert.equal(cevap.status, 200);
  assert.equal((await cevap.json()).durum, 'çalışıyor');
});

test('veritabanına kayıt yazılır ve okunur', () => {
  db.prepare('INSERT INTO binalar (ad, kod, olusturma_zamani) VALUES (?, ?, ?)').run('Deneme', 'TEST01', Date.now());
  assert.equal(db.prepare('SELECT ad FROM binalar WHERE kod = ?').get('TEST01').ad, 'Deneme');
});

test('canlı bağlantı açılır', async () => {
  const baglanti = new WebSocket(`ws://${adres}/canli`);
  const mesaj = await new Promise((geldi, hata) => {
    baglanti.once('message', (veri) => geldi(JSON.parse(veri)));
    baglanti.once('error', hata);
  });
  baglanti.close();
  assert.equal(mesaj.tip, 'merhaba');
});

// Kartını yaparken ilgili satırı gerçek teste çevir.
test.todo('S2: bina oluşturulur, kod ve QR döner');
test.todo('S3: telefon doğru binaya kaydolur');
test.todo('S4: sarsıntı mesajı kaydedilir');
test.todo('S5: iki farklı telefon alarm başlatır');
test.todo('S5: tek telefonun iki mesajı alarm başlatmaz');
test.todo('S5: 5 saniyeden geç gelen haber alarm başlatmaz');
test.todo('S6: alarm sadece kendi binasının telefonlarına gider');
test.todo('S8: 1 dakika içinde ikinci alarm başlamaz');
test.todo('S10: gecikme doğru hesaplanır');
