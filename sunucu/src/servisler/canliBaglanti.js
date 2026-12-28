import { WebSocket, WebSocketServer } from 'ws';
import { telefonBul } from '../veritabani.js';
import { gecikmeleriHesapla } from './gecikme.js';

const YOKLAMA_ARALIGI_MS = 20_000;

// binaId -> (telefonId -> bağlantı)
const binalar = new Map();

/**
 * Açık uygulamalarla canlı bağlantıyı kurar. Adres: ws://.../canli
 * Mesaj biçimleri dokumanlar/api.md dosyasındadır.
 */
export function canliBaglantiKur(sunucu, db, yoklamaAraligiMs = YOKLAMA_ARALIGI_MS) {
  const wss = new WebSocketServer({ server: sunucu, path: '/canli' });

  wss.on('connection', (baglanti) => {
    let telefon = null;
    baglanti.canli = true;

    baglanti.on('error', (hata) => console.error('Bağlantı hatası:', hata.message));
    baglanti.on('pong', () => {
      baglanti.canli = true;
    });
    baglanti.on('close', () => listedenCikar(telefon, baglanti));

    baglanti.on('message', (veri) => {
      const geldigiZaman = Date.now();
      let mesaj;
      try {
        mesaj = JSON.parse(veri);
      } catch {
        return; // JSON olmayan mesaj sunucuyu durdurmasın
      }

      if (mesaj?.tip === 'baglan') {
        listedenCikar(telefon, baglanti);
        telefon = telefonBul(db, mesaj.telefonId) ?? null;
        // Kayıtlar silinip numara başka telefona verilmiş olabilir
        if (telefon && mesaj.cihazId && mesaj.cihazId !== telefon.cihaz_id) telefon = null;
        if (telefon) {
          listeyeEkle(telefon, baglanti);
          // Kopukken değişen ayarı kaçırmasın
          baglanti.send(ayarMesaji(db, telefon.bina_id));
        } else baglanti.send(JSON.stringify({ tip: 'hata', hata: 'Telefon bulunamadı' }));
      } else if (mesaj?.tip === 'alarm-basladi' && telefon) {
        cevabiKaydet(db, mesaj.alarmId, telefon, geldigiZaman);
      }
    });

    baglanti.send(JSON.stringify({ tip: 'merhaba' }));
  });

  // İnterneti sessizce kopan telefonlar "bağlı" görünmesin.
  // Render ping'i telefona iletmiyor, kendisi cevaplıyor. Bu yüzden ayrıca normal bir mesaj da yollanır:
  // boş duran bağlantı ağda kapanmaz, mesaj gelmezse telefon koptuğunu anlayıp yeniden bağlanır.
  const yoklama = setInterval(() => {
    for (const baglanti of wss.clients) {
      if (!baglanti.canli) {
        baglanti.terminate();
        continue;
      }
      baglanti.canli = false;
      baglanti.ping();
      baglanti.send(JSON.stringify({ tip: 'yokla' }));
    }
  }, yoklamaAraligiMs);
  wss.on('close', () => clearInterval(yoklama));

  return wss;
}

/** Alarmı yalnızca o binanın bağlı telefonlarına yollar. */
export function alarmiYolla(binaId, alarm) {
  binayaYolla(binaId, JSON.stringify({ tip: 'alarm', alarmId: alarm.id, kararZamani: alarm.kararZamani }));
}

/** Binanın güncel ayarlarını o binanın bağlı telefonlarına yollar. */
export function ayariYolla(db, binaId) {
  binayaYolla(binaId, ayarMesaji(db, binaId));
}

function ayarMesaji(db, binaId) {
  const ayar = db
    .prepare(
      `SELECT kod AS binaKodu, esik_g AS esikG, alarm_bekleme_sn AS alarmBeklemeSn,
              MAX(olusturma_zamani, ayar_zamani) AS ayarZamani
       FROM binalar WHERE id = ?`,
    )
    .get(binaId);
  return JSON.stringify({ tip: 'ayar', ...ayar });
}

function binayaYolla(binaId, mesaj) {
  for (const baglanti of binalar.get(binaId)?.values() ?? []) {
    if (baglanti.readyState === WebSocket.OPEN) baglanti.send(mesaj);
  }
}

/** Telefonun şu an canlı bağlantısı var mı? */
export function bagliMi(binaId, telefonId) {
  return binalar.get(binaId)?.get(telefonId)?.readyState === WebSocket.OPEN;
}

function listeyeEkle(telefon, baglanti) {
  if (!binalar.has(telefon.bina_id)) binalar.set(telefon.bina_id, new Map());
  // Aynı telefon yeniden bağlandıysa eskisinin yerine yenisi geçer
  binalar.get(telefon.bina_id).set(telefon.id, baglanti);
}

function listedenCikar(telefon, baglanti) {
  const bina = telefon && binalar.get(telefon.bina_id);
  // Eski bağlantı geç kapanırsa yenisini silmesin
  if (bina?.get(telefon.id) !== baglanti) return;
  bina.delete(telefon.id);
  if (bina.size === 0) binalar.delete(telefon.bina_id);
}

/** Telefonun "alarm bende başladı" cevabını yazar. İkinci cevap gelirse ilki korunur. */
function cevabiKaydet(db, alarmId, telefon, zaman) {
  if (!Number.isInteger(alarmId)) return;
  const alarm = db.prepare('SELECT id FROM alarmlar WHERE id = ? AND bina_id = ?').get(alarmId, telefon.bina_id);
  if (!alarm) return;

  const { changes } = db
    .prepare('INSERT OR IGNORE INTO alarm_cevaplari (alarm_id, telefon_id, basladi_zamani) VALUES (?, ?, ?)')
    .run(alarmId, telefon.id, zaman);
  if (!changes) return;

  const sure = gecikmeleriHesapla(db, alarmId).find((satir) => satir.telefonId === telefon.id);
  if (sure) {
    console.log(`Alarm ${alarmId}: telefon ${telefon.id}, ilk haberden ${saniye(sure.ilkHaberden)}, ikinci haberden ${saniye(sure.ikinciHaberden)}`);
  }
}

function saniye(ms) {
  return `${(ms / 1000).toFixed(2).replace('.', ',')} sn`;
}
