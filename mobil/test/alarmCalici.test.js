import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alarmSesiniCal } from '../src/alarmCalici.js';

/** Telefondaki oynatıcının yerine geçer. calisir: play() çağrısı sesi gerçekten başlatıyor mu */
function sahteOynatici(calisir = true) {
  return {
    calisir,
    playing: false,
    denemeler: 0,
    play() {
      this.denemeler += 1;
      this.playing = this.calisir;
    },
    pause() {
      this.playing = false;
    },
  };
}
const hazir = async () => {};
const siradakiler = () => new Promise((bitti) => setImmediate(bitti));

test('ses, telefonun ses ayarı bitince döngüde çalmaya başlar', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const oynatici = sahteOynatici();
  let ayarBitti;
  const durdur = alarmSesiniCal(oynatici, () => new Promise((bitti) => (ayarBitti = bitti)));
  await siradakiler();
  assert.equal(oynatici.playing, false);
  ayarBitti();
  await siradakiler();
  assert.equal(oynatici.playing, true);
  assert.equal(oynatici.loop, true);
  durdur();
});

test('yarıda kesilen ya da geç açılan ses bir saniye içinde yeniden başlar', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const oynatici = sahteOynatici(false);
  const durdur = alarmSesiniCal(oynatici, hazir);
  await siradakiler();
  assert.equal(oynatici.playing, false);
  oynatici.calisir = true;
  t.mock.timers.tick(1000);
  assert.equal(oynatici.playing, true);
  oynatici.playing = false;
  t.mock.timers.tick(1000);
  assert.equal(oynatici.playing, true);
  // Çalan sese dokunulmaz
  const deneme = oynatici.denemeler;
  t.mock.timers.tick(5000);
  assert.equal(oynatici.denemeler, deneme);
  durdur();
});

test('ses ayarı hata verse de alarm çalar', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  t.mock.method(console, 'warn', () => {});
  const oynatici = sahteOynatici();
  const durdur = alarmSesiniCal(oynatici, () => Promise.reject(new Error('ayar yapılamadı')));
  await siradakiler();
  assert.equal(oynatici.playing, true);
  durdur();
});

test('ekran kapanınca ses durur ve yeniden başlamaz', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const oynatici = sahteOynatici();
  alarmSesiniCal(oynatici, hazir)(); // Ayar bitmeden kapandı
  await siradakiler();
  assert.equal(oynatici.denemeler, 0);
  const durdur = alarmSesiniCal(oynatici, hazir);
  await siradakiler();
  durdur();
  t.mock.timers.tick(5000);
  assert.equal(oynatici.playing, false);
});
