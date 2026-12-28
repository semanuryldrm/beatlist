import { test, before, after } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import express from 'express';
import { WebSocket } from 'ws';
import { AYARLAR as ALGILAMA } from '../../algilama/src/ayarlar.js';
import { AYARLAR } from '../src/ayarlar.js';
import { binaBul, veritabaniAc } from '../src/veritabani.js';
import { uygulamaOlustur } from '../src/uygulama.js';
import { barkYolla } from '../src/servisler/barkBildirimi.js';
import { canliBaglantiKur } from '../src/servisler/canliBaglanti.js';
import { alarmKarariVer } from '../src/servisler/cokluOnay.js';
import { gecikmeleriHesapla } from '../src/servisler/gecikme.js';
import { ntfyRotasi } from '../src/servisler/ntfyAkisi.js';
import { pushYolla } from '../src/servisler/pushBildirimi.js';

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

// ---------- Yardımcılar ----------

async function yolla(yol, veri) {
  const cevap = await fetch(`http://${adres}${yol}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(veri),
  });
  return { kod: cevap.status, veri: await cevap.json() };
}

async function degistir(yol, veri) {
  const cevap = await fetch(`http://${adres}${yol}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(veri),
  });
  return { kod: cevap.status, veri: await cevap.json() };
}

async function al(yol) {
  const cevap = await fetch(`http://${adres}${yol}`);
  return { kod: cevap.status, veri: await cevap.json() };
}

const binaAc = async (ad = 'Deneme') => (await yolla('/binalar', { ad })).veri;
const telefonAc = async (bina, tur = 'android') => (await yolla('/telefonlar', { binaKodu: bina.kod, tur })).veri;
const haberYaz = (telefon, zaman) =>
  db.prepare('INSERT INTO sarsintilar (bina_id, telefon_id, sunucu_zamani) VALUES (?, ?, ?)').run(telefon.binaId, telefon.id, zaman);

/** Koşul sağlanana kadar bekler, en fazla 2 saniye. */
async function bekle(kosul) {
  const bitis = Date.now() + 2000;
  while (!(await kosul())) {
    if (Date.now() > bitis) throw new Error('Beklenen durum oluşmadı');
    await new Promise((tamam) => setTimeout(tamam, 10));
  }
}

/** Telefon gibi bağlanır, gelen alarmları biriktirir. */
async function canliBaglan(bina, telefon) {
  const baglanti = new WebSocket(`ws://${adres}/canli`);
  const alarmlar = [];
  const ayarlar = [];
  baglanti.on('message', (veri) => {
    const mesaj = JSON.parse(veri);
    if (mesaj.tip === 'alarm') alarmlar.push(mesaj);
    if (mesaj.tip === 'ayar') ayarlar.push(mesaj);
  });
  await new Promise((acildi) => baglanti.once('open', acildi));
  const mesajYolla = (mesaj) => baglanti.send(JSON.stringify(mesaj));
  mesajYolla({ tip: 'baglan', telefonId: telefon.id });
  await bekle(async () => (await al(`/binalar/${bina.kod}/telefonlar`)).veri.find((t) => t.id === telefon.id).bagli);
  return { baglanti, alarmlar, ayarlar, mesajYolla };
}

// ---------- Kartlar ----------

test('S1: bina ve ona bağlı telefon yazılıp geri okunur', () => {
  const bina = db.prepare('INSERT INTO binalar (ad, kod, olusturma_zamani) VALUES (?, ?, ?)').run('Atölye', 'TEST02', 1);
  db.prepare('INSERT INTO telefonlar (bina_id, tur, kayit_zamani) VALUES (?, ?, ?)').run(bina.lastInsertRowid, 'ios', 1);
  const satir = db.prepare('SELECT b.ad, t.tur, t.rol FROM telefonlar t JOIN binalar b ON b.id = t.bina_id WHERE b.kod = ?').get('TEST02');
  assert.deepEqual({ ...satir }, { ad: 'Atölye', tur: 'ios', rol: 'sakin' });
});

test('S2: bina oluşturulur, kod ve QR döner', async () => {
  const { kod, veri } = await yolla('/binalar', { ad: 'A Blok' });
  assert.equal(kod, 201);
  assert.equal(veri.ad, 'A Blok');
  assert.match(veri.kod, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.match(veri.qr, /^data:image\/png;base64,/);

  assert.deepEqual((await al(`/binalar/${veri.kod}`)).veri, veri);
  assert.equal((await al(`/binalar/${veri.kod.toLowerCase()}`)).kod, 200);
  assert.equal((await al('/binalar/YANLIS')).kod, 404);
  assert.equal((await yolla('/binalar', { ad: '  ' })).kod, 400);
});

test('S3: telefon doğru binaya kaydolur', async () => {
  const bina = await binaAc('B Blok');
  const { kod, veri } = await yolla('/telefonlar', { binaKodu: bina.kod, tur: 'android', bildirimAdresi: 'ExponentPushToken[a]' });
  assert.equal(kod, 201);
  assert.deepEqual(veri, { id: veri.id, binaId: bina.id, binaAdi: 'B Blok' });
  const satir = db.prepare('SELECT bina_id, tur, rol, bildirim_adresi FROM telefonlar WHERE id = ?').get(veri.id);
  assert.deepEqual({ ...satir }, { bina_id: bina.id, tur: 'android', rol: 'sakin', bildirim_adresi: 'ExponentPushToken[a]' });

  assert.equal((await yolla('/telefonlar', { binaKodu: 'YANLIS', tur: 'ios' })).kod, 404);
  assert.equal((await yolla('/telefonlar', { binaKodu: bina.kod, tur: 'windows' })).kod, 400);
});

test('S4: sarsıntı mesajı kaydedilir', async () => {
  const telefon = await telefonAc(await binaAc());
  const once = Date.now();
  const { kod, veri } = await yolla('/sarsintilar', { telefonId: telefon.id, telefonZamani: 123 });
  assert.equal(kod, 201);
  assert.equal(veri.alarm, false);
  const satir = db.prepare('SELECT * FROM sarsintilar WHERE id = ?').get(veri.id);
  assert.equal(satir.bina_id, telefon.binaId);
  assert.equal(satir.telefon_id, telefon.id);
  assert.equal(satir.telefon_zamani, 123);
  assert.ok(satir.sunucu_zamani >= once && satir.sunucu_zamani <= Date.now());

  assert.equal((await yolla('/sarsintilar', { telefonId: 999999 })).kod, 404);
});

test('S5: iki farklı telefon alarm başlatır', async () => {
  const bina = await binaAc();
  const [bir, iki] = [await telefonAc(bina), await telefonAc(bina)];
  assert.equal((await yolla('/sarsintilar', { telefonId: bir.id })).veri.alarm, false);
  assert.equal((await yolla('/sarsintilar', { telefonId: iki.id })).veri.alarm, true);
});

test('S5: tek telefonun iki mesajı alarm başlatmaz', async () => {
  const telefon = await telefonAc(await binaAc());
  haberYaz(telefon, 1000);
  haberYaz(telefon, 2000);
  assert.equal(alarmKarariVer(db, telefon.binaId, 2000), null);
});

test('S5: farklı binalardaki iki telefon alarm başlatmaz', async () => {
  const bir = await telefonAc(await binaAc());
  const iki = await telefonAc(await binaAc());
  haberYaz(bir, 1000);
  haberYaz(iki, 1000);
  assert.equal(alarmKarariVer(db, bir.binaId, 1000), null);
  assert.equal(alarmKarariVer(db, iki.binaId, 1000), null);
});

test('S5: 5 saniyeden geç gelen haber alarm başlatmaz', async () => {
  const bina = await binaAc();
  const [bir, iki] = [await telefonAc(bina), await telefonAc(bina)];
  haberYaz(bir, 1000);
  haberYaz(iki, 6001);
  assert.equal(alarmKarariVer(db, bina.id, 6001), null);
});

test('S6: alarm sadece kendi binasının telefonlarına gider', async () => {
  const [a, b] = [await binaAc('A'), await binaAc('B')];
  const [a1, a2, b1] = [await telefonAc(a), await telefonAc(a, 'ios'), await telefonAc(b)];
  const [c1, c2, c3] = [await canliBaglan(a, a1), await canliBaglan(a, a2), await canliBaglan(b, b1)];

  c1.baglanti.send('bu JSON değil'); // sunucu çökmemeli
  await yolla('/sarsintilar', { telefonId: a1.id });
  await yolla('/sarsintilar', { telefonId: a2.id });
  await bekle(() => c1.alarmlar.length && c2.alarmlar.length);
  assert.equal(c1.alarmlar.length, 1);
  assert.deepEqual(Object.keys(c1.alarmlar[0]).sort(), ['alarmId', 'kararZamani', 'tip']);

  // B binasına kendi alarmını yollayınca listesinde yalnızca o olmalı
  await yolla('/sarsintilar', { telefonId: (await telefonAc(b)).id });
  await yolla('/sarsintilar', { telefonId: b1.id });
  await bekle(() => c3.alarmlar.length);
  assert.equal(c3.alarmlar.length, 1);
  assert.notEqual(c3.alarmlar[0].alarmId, c1.alarmlar[0].alarmId);
  for (const c of [c1, c2, c3]) c.baglanti.close();
});

test('S6: kopan telefon yeniden bağlanıp alarm alır', async () => {
  const bina = await binaAc();
  const [bir, iki] = [await telefonAc(bina), await telefonAc(bina)];
  const eski = await canliBaglan(bina, bir);
  eski.baglanti.close();
  await bekle(async () => !(await al(`/binalar/${bina.kod}/telefonlar`)).veri[0].bagli);

  const yeni = await canliBaglan(bina, bir);
  await yolla('/sarsintilar', { telefonId: bir.id });
  await yolla('/sarsintilar', { telefonId: iki.id });
  await bekle(() => yeni.alarmlar.length);
  assert.equal(eski.alarmlar.length, 0);
  yeni.baglanti.close();
});

test('S7: push doğru biçimde yollanır, geçersiz adres atlanır', async () => {
  const yollanan = [];
  const sahteExpo = {
    chunkPushNotifications: (mesajlar) => [mesajlar],
    sendPushNotificationsAsync: async (grup) => {
      yollanan.push(...grup);
      return grup.map(() => ({ status: 'ok', id: 'x' }));
    },
  };
  await pushYolla(['ExponentPushToken[abc]', 'bozuk-adres'], { id: 7 }, sahteExpo);
  assert.equal(yollanan.length, 1);
  assert.equal(yollanan[0].to, 'ExponentPushToken[abc]');
  assert.equal(yollanan[0].priority, 'high');
  assert.equal(yollanan[0].channelId, 'alarm');
  assert.deepEqual(yollanan[0].data, { alarmId: 7 });
});

/** ntfy uygulaması gibi bina koduna abone olur, gelen satırları toplar. */
async function ntfyDinle(kod, { sorgu = 'since=none', kok = adres } = {}) {
  const kapat = new AbortController();
  const cevap = await fetch(`http://${kok}/${kod}/json?${sorgu}`, { signal: kapat.signal });
  const satirlar = [];
  const okuma = (async () => {
    let kalan = '';
    for await (const parca of cevap.body.pipeThrough(new TextDecoderStream())) {
      const parcalar = (kalan + parca).split('\n');
      kalan = parcalar.pop();
      satirlar.push(...parcalar.map((satir) => JSON.parse(satir)));
    }
  })().catch(() => {});
  return { cevap, satirlar, okuma, alarmlar: () => satirlar.filter((s) => s.event === 'message'), kapat: () => kapat.abort() };
}

async function alarmBaslat(bina) {
  const [bir, iki] = [await telefonAc(bina), await telefonAc(bina)];
  await yolla('/sarsintilar', { telefonId: bir.id });
  const { kod, veri } = await yolla('/sarsintilar', { telefonId: iki.id });
  assert.equal(kod, 201);
  assert.equal(veri.alarm, true);
}

test('ntfy: alarm yalnızca o binayı dinleyen telefonlara, en yüksek öncelikle gider', async () => {
  const [bina, baska] = [await binaAc(), await binaAc()];
  const [bir, iki, uzak] = [await ntfyDinle(bina.kod), await ntfyDinle(bina.kod), await ntfyDinle(baska.kod)];
  await bekle(() => bir.satirlar[0]?.event === 'open');

  await alarmBaslat(bina);
  await bekle(() => bir.alarmlar().length && iki.alarmlar().length);
  const alarm = bir.alarmlar()[0];
  assert.equal(alarm.topic, bina.kod);
  assert.equal(alarm.priority, 5);
  assert.equal(alarm.title, 'DEPREM UYARISI');
  assert.equal(alarm.message, 'Çök, kapan, tutun');
  assert.equal(uzak.alarmlar().length, 0);

  // Kısa süre kopan telefon dönünce alarmı alır, daha önce aldıysa ikinci kez almaz
  const poll = async (since) => {
    const dinleyen = await ntfyDinle(bina.kod, { sorgu: `poll=1&since=${since}` });
    await dinleyen.okuma;
    return dinleyen.alarmlar().length;
  };
  assert.equal(await poll('none'), 1);
  assert.equal(await poll(alarm.id), 0);
  for (const dinleyen of [bir, iki, uzak]) dinleyen.kapat();
});

test('ntfy: eski alarm tekrar yollanmaz, bilinmeyen bina 404 döner, boş bağlantıya yoklama gider', async () => {
  const bina = await binaAc();
  db.prepare('INSERT INTO alarmlar (bina_id, ilk_haber_zamani, ikinci_haber_zamani, karar_zamani) VALUES (?, 1, 1, ?)').run(
    bina.id,
    Date.now() - 61_000,
  );
  const ayri = createServer(express().use(ntfyRotasi(db, 20)));
  await new Promise((hazir) => ayri.listen(0, hazir));
  const dinleyen = await ntfyDinle(bina.kod, { kok: `localhost:${ayri.address().port}` });
  await bekle(() => dinleyen.satirlar.filter((s) => s.event === 'keepalive').length >= 2);
  assert.equal(dinleyen.alarmlar().length, 0);
  dinleyen.kapat();
  ayri.closeAllConnections();
  ayri.close();

  assert.equal((await al('/YOKYOK/json')).kod, 404);
});

test('Bark: yalnızca demo binasında, her iPhone için gider; bozulsa da alarm gecikmez', async () => {
  const gelenler = [];
  let cevapla = (cevap) => cevap.end('{}');
  const bark = createServer((istek, cevap) => {
    let govde = '';
    istek.on('data', (parca) => (govde += parca));
    istek.on('end', () => {
      gelenler.push(JSON.parse(govde));
      cevapla(cevap);
    });
  });
  await new Promise((hazir) => bark.listen(0, hazir));
  const eski = AYARLAR.bark;
  AYARLAR.bark = { adres: `http://localhost:${bark.address().port}`, anahtarlar: ['bir', 'iki'], sureMs: 200 };
  const eskiDemo = AYARLAR.demoBinasi;

  try {
    await alarmBaslat(await binaAc());
    const demo = await binaAc();
    AYARLAR.demoBinasi = { ad: demo.ad, kod: demo.kod };
    await alarmBaslat(demo);
    await bekle(() => gelenler.length === 2);
    assert.deepEqual(gelenler.map((g) => g.device_key).sort(), ['bir', 'iki']); // öteki binanın alarmı gelmedi
    assert.equal(gelenler[0].level, 'critical');
    assert.equal(gelenler[0].call, '1');

    const durumlar = {
      'cevap vermiyor': () => {},
      'hata dönüyor': (cevap) => cevap.writeHead(500).end(),
      'ulaşılamıyor': null,
    };
    for (const [ad, davranis] of Object.entries(durumlar)) {
      cevapla = davranis;
      if (!davranis) AYARLAR.bark = { ...AYARLAR.bark, adres: 'http://localhost:1' };
      const bina = await binaAc();
      AYARLAR.demoBinasi = { ad: bina.ad, kod: bina.kod };
      const canli = await canliBaglan(bina, await telefonAc(bina));
      const basla = Date.now();
      await alarmBaslat(bina);
      await bekle(() => canli.alarmlar.length === 1);
      assert.ok(Date.now() - basla < 180, `Bark ${ad}: alarm gecikti`);
      canli.baglanti.close();
      await new Promise((bitti) => setTimeout(bitti, 250)); // Bark'ın süresi dolsun
      assert.equal((await al('/saglik')).kod, 200);
    }

    const adet = gelenler.length;
    await barkYolla({ ...AYARLAR.bark, anahtarlar: [] });
    assert.equal(gelenler.length, adet);
  } finally {
    AYARLAR.bark = eski;
    AYARLAR.demoBinasi = eskiDemo;
    bark.closeAllConnections();
    bark.close();
  }
});

test('S8: 15 saniye içinde ikinci alarm başlamaz', async () => {
  const [bina, baska] = [await binaAc(), await binaAc()];
  const [bir, iki] = [await telefonAc(bina), await telefonAc(bina)];
  const [uc, dort] = [await telefonAc(baska), await telefonAc(baska)];
  const sallama = (zaman) => {
    haberYaz(bir, zaman);
    haberYaz(iki, zaman);
    return alarmKarariVer(db, bina.id, zaman);
  };
  assert.ok(sallama(100_000));
  assert.equal(sallama(101_000), null);
  assert.equal(sallama(114_999), null);

  // Başka bina bu engelden etkilenmez
  haberYaz(uc, 101_000);
  haberYaz(dort, 101_000);
  assert.ok(alarmKarariVer(db, baska.id, 101_000));

  assert.ok(sallama(115_000));
});

test('S8: bekleme süresi bina başına değişir ve hemen geçerli olur', async () => {
  const [bina, baska] = [await binaAc(), await binaAc()];
  const [bir, iki] = [await telefonAc(bina), await telefonAc(bina)];
  assert.equal(bina.alarmBeklemeSn, 15);
  const sallama = (zaman) => {
    haberYaz(bir, zaman);
    haberYaz(iki, zaman);
    return alarmKarariVer(db, bina.id, zaman);
  };
  assert.ok(sallama(100_000));

  // Alarmdan sonra uzatılan süre o alarm için de geçerlidir
  const uzun = await degistir(`/binalar/${bina.kod}`, { alarmBeklemeSn: 60 });
  assert.equal(uzun.kod, 200);
  assert.ok(uzun.veri.ayarZamani > bina.ayarZamani);
  assert.deepEqual(uzun.veri, { ...bina, alarmBeklemeSn: 60, ayarZamani: uzun.veri.ayarZamani });
  assert.equal(sallama(159_999), null);
  assert.ok(sallama(160_000));

  await degistir(`/binalar/${bina.kod}`, { alarmBeklemeSn: 10 });
  assert.equal(sallama(169_999), null);
  assert.ok(sallama(170_000));

  assert.equal((await al(`/binalar/${bina.kod}`)).veri.alarmBeklemeSn, 10);
  assert.equal((await al(`/binalar/${baska.kod}`)).veri.alarmBeklemeSn, 15);
});

test('S8: eşik bina başına değişir, bağlı telefonlara gider', async () => {
  const [a, b] = [await binaAc('A'), await binaAc('B')];
  const [a1, b1] = [await telefonAc(a), await telefonAc(b, 'ios')];
  const [c1, c2] = [await canliBaglan(a, a1), await canliBaglan(b, b1)];
  const ilkAyar = (bina) => ({ tip: 'ayar', binaKodu: bina.kod, esikG: 0.08, alarmBeklemeSn: 15, ayarZamani: bina.ayarZamani });
  await bekle(() => c1.ayarlar.length && c2.ayarlar.length);
  assert.deepEqual(c1.ayarlar, [ilkAyar(a)]); // bağlanınca güncel ayar gelir

  const { kod, veri } = await degistir(`/binalar/${a.kod}`, { esikG: 0.12 });
  assert.equal(kod, 200);
  assert.deepEqual(veri, { ...a, esikG: 0.12, ayarZamani: veri.ayarZamani }); // gönderilmeyen süre değişmez
  const son = (await degistir(`/binalar/${a.kod}`, { esikG: 0.1, alarmBeklemeSn: 30 })).veri;
  assert.ok(son.ayarZamani > veri.ayarZamani && veri.ayarZamani > a.ayarZamani); // aynı milisaniyede bile büyür
  await bekle(() => c1.ayarlar.length === 3);
  assert.deepEqual(c1.ayarlar.slice(1), [
    { tip: 'ayar', binaKodu: a.kod, esikG: 0.12, alarmBeklemeSn: 15, ayarZamani: veri.ayarZamani },
    { tip: 'ayar', binaKodu: a.kod, esikG: 0.1, alarmBeklemeSn: 30, ayarZamani: son.ayarZamani },
  ]);
  assert.deepEqual(c2.ayarlar, [ilkAyar(b)]); // başka binaya gitmez
  for (const c of [c1, c2]) c.baglanti.close();
});

test('S8: geçersiz eşik ve boş istek kaydedilmez', async () => {
  const bina = await binaAc();
  for (const ayar of [{ esikG: 0.069 }, { esikG: 0.31 }, { esikG: '0.1' }, { esikG: null }, { esikG: 0.1, alarmBeklemeSn: 5 }, {}]) {
    assert.equal((await degistir(`/binalar/${bina.kod}`, ayar)).kod, 400);
  }
  assert.deepEqual((await al(`/binalar/${bina.kod}`)).veri, bina);
});

test('S8: eşiğin varsayılanı ve en az değeri algılama koduyla aynı', () => {
  assert.equal(AYARLAR.esikG.varsayilan, ALGILAMA.titresimEsigi);
  assert.equal(AYARLAR.esikG.enAz, ALGILAMA.sabitlikEsigi);
});

test('S8: geçersiz bekleme süresi kaydedilmez', async () => {
  const bina = await binaAc();
  for (const sure of [9, 61, 12.5, '20', null]) {
    const { kod, veri } = await degistir(`/binalar/${bina.kod}`, { alarmBeklemeSn: sure });
    assert.equal(kod, 400);
    assert.equal(veri.hata, 'Bekleme süresi 10 ile 60 saniye arasında tam sayı olmalı');
  }
  assert.equal((await al(`/binalar/${bina.kod}`)).veri.alarmBeklemeSn, 15);
  assert.equal((await degistir('/binalar/YANLIS', { alarmBeklemeSn: 20 })).kod, 404);
});

test('S8: eski veritabanındaki binalar varsayılan ayarlarla açılır, seçilen süre dosyada kalır', () => {
  const klasor = mkdtempSync(join(tmpdir(), 'beatlist-'));
  const dosya = join(klasor, 'eski.sqlite');
  const eski = new DatabaseSync(dosya);
  eski.exec('CREATE TABLE binalar (id INTEGER PRIMARY KEY AUTOINCREMENT, ad TEXT NOT NULL, kod TEXT NOT NULL UNIQUE, olusturma_zamani INTEGER NOT NULL)');
  eski.exec("INSERT INTO binalar (ad, kod, olusturma_zamani) VALUES ('Eski', 'ESKI22', 1)");
  eski.close();

  const yeni = veritabaniAc(dosya);
  assert.equal(binaBul(yeni, 'ESKI22').alarmBeklemeSn, 15);
  assert.equal(binaBul(yeni, 'ESKI22').esikG, 0.08);
  yeni.exec('UPDATE binalar SET alarm_bekleme_sn = 30');
  yeni.close();

  const tekrar = veritabaniAc(dosya);
  assert.equal(binaBul(tekrar, 'ESKI22').alarmBeklemeSn, 30);
  tekrar.close();
  rmSync(klasor, { recursive: true });
});

test('S10: gecikme doğru hesaplanır', async () => {
  const bina = await binaAc();
  const [bir, iki] = [await telefonAc(bina), await telefonAc(bina)];
  const t = Date.now() + 1000;
  haberYaz(bir, t);
  haberYaz(iki, t + 800);
  const alarm = alarmKarariVer(db, bina.id, t + 800);
  db.prepare('INSERT INTO alarm_cevaplari VALUES (?, ?, ?)').run(alarm.id, bir.id, t + 2000);
  assert.deepEqual(gecikmeleriHesapla(db, alarm.id), [
    { telefonId: bir.id, ilkHaberden: 2000, ikinciHaberden: 1200 },
    { telefonId: iki.id, ilkHaberden: null, ikinciHaberden: null }, // cevap yok
  ]);
});

test('S10, S11: alarm cevabı kaydedilir, yönetici verileri döner', async () => {
  const bina = await binaAc();
  const [bir, iki] = [await telefonAc(bina), await telefonAc(bina, 'ios')];
  const c = await canliBaglan(bina, bir);
  await yolla('/sarsintilar', { telefonId: bir.id });
  await yolla('/sarsintilar', { telefonId: iki.id });
  await bekle(() => c.alarmlar.length);

  const { alarmId } = c.alarmlar[0];
  const gecikmeOku = async () => (await al(`/binalar/${bina.kod}/alarmlar`)).veri[0].gecikmeler[0].ilkHaberden;
  c.mesajYolla({ tip: 'alarm-basladi', alarmId });
  await bekle(async () => (await gecikmeOku()) !== null);
  const ilk = await gecikmeOku();
  assert.ok(ilk >= 0 && ilk < 3000);

  // İkinci cevap ilkini değiştirmez
  await new Promise((tamam) => setTimeout(tamam, 50));
  c.mesajYolla({ tip: 'alarm-basladi', alarmId });
  await new Promise((tamam) => setTimeout(tamam, 50));
  assert.equal(await gecikmeOku(), ilk);

  assert.deepEqual((await al(`/binalar/${bina.kod}/telefonlar`)).veri, [
    { id: bir.id, tur: 'android', rol: 'sakin', bagli: true },
    { id: iki.id, tur: 'ios', rol: 'sakin', bagli: false },
  ]);
  assert.equal((await al('/binalar/YANLIS/telefonlar')).kod, 404);
  assert.equal((await al('/binalar/YANLIS/alarmlar')).kod, 404);
  c.baglanti.close();
});

test('S3: aynı cihaz yeniden katılınca ikinci kez kaydolmaz', async () => {
  const [a, b] = [await binaAc('A'), await binaAc('B')];
  const kayit = { binaKodu: a.kod, tur: 'android', cihazId: 'cihaz-1' };
  const ilk = await yolla('/telefonlar', kayit);
  const ikinci = await yolla('/telefonlar', { ...kayit, bildirimAdresi: 'ExponentPushToken[yeni]' });
  assert.equal(ilk.kod, 201);
  assert.equal(ikinci.kod, 200);
  assert.deepEqual(ikinci.veri, ilk.veri);
  assert.equal((await al(`/binalar/${a.kod}/telefonlar`)).veri.length, 1);
  assert.equal(db.prepare('SELECT bildirim_adresi FROM telefonlar WHERE id = ?').get(ilk.veri.id).bildirim_adresi, 'ExponentPushToken[yeni]');

  // Başka binaya geçince eski binanın listesinden çıkar
  const tasinan = await yolla('/telefonlar', { ...kayit, binaKodu: b.kod });
  assert.deepEqual(tasinan.veri, { id: ilk.veri.id, binaId: b.id, binaAdi: 'B' });
  assert.equal((await al(`/binalar/${a.kod}/telefonlar`)).veri.length, 0);

  assert.equal((await yolla('/telefonlar', { ...kayit, cihazId: ' ' })).kod, 400);
});

test('S3: eski veritabanı dosyasına cihaz_id sütunu eklenir', () => {
  const klasor = mkdtempSync(join(tmpdir(), 'beatlist-'));
  const dosya = join(klasor, 'eski.sqlite');
  const eski = new DatabaseSync(dosya);
  eski.exec(`CREATE TABLE telefonlar (id INTEGER PRIMARY KEY AUTOINCREMENT, bina_id INTEGER NOT NULL, tur TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'sakin', bildirim_adresi TEXT, kayit_zamani INTEGER NOT NULL)`);
  eski.exec("INSERT INTO telefonlar (bina_id, tur, kayit_zamani) VALUES (1, 'ios', 1), (1, 'ios', 1)");
  eski.close();

  const yeni = veritabaniAc(dosya);
  assert.deepEqual({ ...yeni.prepare('SELECT COUNT(*) AS adet, COUNT(cihaz_id) AS dolu FROM telefonlar').get() }, { adet: 2, dolu: 0 });
  yeni.close();
  rmSync(klasor, { recursive: true });
});

test('S6: tanınmayan telefona hata yollanır', async () => {
  const bina = await binaAc();
  const telefon = (await yolla('/telefonlar', { binaKodu: bina.kod, tur: 'ios', cihazId: 'cihaz-2' })).veri;
  const baglanti = new WebSocket(`ws://${adres}/canli`);
  const hatalar = [];
  baglanti.on('message', (veri) => {
    const mesaj = JSON.parse(veri);
    if (mesaj.tip === 'hata') hatalar.push(mesaj.hata);
  });
  await new Promise((acildi) => baglanti.once('open', acildi));
  const baglan = (mesaj) => baglanti.send(JSON.stringify({ tip: 'baglan', ...mesaj }));

  baglan({ telefonId: 999999 });
  await bekle(() => hatalar.length === 1);
  assert.equal(hatalar[0], 'Telefon bulunamadı');

  // Numara var ama başka cihaza ait
  baglan({ telefonId: telefon.id, cihazId: 'baska-cihaz' });
  await bekle(() => hatalar.length === 2);

  baglan({ telefonId: telefon.id, cihazId: 'cihaz-2' });
  await bekle(async () => (await al(`/binalar/${bina.kod}/telefonlar`)).veri[0].bagli);
  assert.equal(hatalar.length, 2);
  baglanti.close();
});

test('S6: açık bağlantıya düzenli "yokla" mesajı gider', async () => {
  const ayri = createServer();
  const ayriWss = canliBaglantiKur(ayri, db, 30);
  await new Promise((hazir) => ayri.listen(0, hazir));
  const baglanti = new WebSocket(`ws://localhost:${ayri.address().port}/canli`);
  let yoklama = 0;
  baglanti.on('message', (veri) => {
    if (JSON.parse(veri).tip === 'yokla') yoklama += 1;
  });
  await bekle(() => yoklama >= 2);
  baglanti.terminate();
  ayriWss.close();
  ayri.close();
});
