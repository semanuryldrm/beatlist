import { DatabaseSync } from 'node:sqlite';
import { AYARLAR } from './ayarlar.js';

const BEKLEME_SUTUNU = `alarm_bekleme_sn INTEGER NOT NULL DEFAULT ${AYARLAR.alarmBeklemeSn.varsayilan}`;
const ESIK_SUTUNU = `esik_g REAL NOT NULL DEFAULT ${AYARLAR.esikG.varsayilan}`;
// Ayarın son değiştiği an, hiç değişmediyse 0
const AYAR_ZAMANI_SUTUNU = 'ayar_zamani INTEGER NOT NULL DEFAULT 0';

/**
 * Veritabanını açar, tablolar yoksa oluşturur.
 * Bütün zamanlar milisaniyedir (Date.now()).
 */
export function veritabaniAc(dosya) {
  const db = new DatabaseSync(dosya);

  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS binalar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ad TEXT NOT NULL,
      kod TEXT NOT NULL UNIQUE,
      olusturma_zamani INTEGER NOT NULL,
      ${BEKLEME_SUTUNU},
      ${ESIK_SUTUNU},
      ${AYAR_ZAMANI_SUTUNU}
    );

    CREATE TABLE IF NOT EXISTS telefonlar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bina_id INTEGER NOT NULL REFERENCES binalar(id),
      tur TEXT NOT NULL CHECK (tur IN ('android', 'ios')),
      rol TEXT NOT NULL DEFAULT 'sakin' CHECK (rol IN ('sakin', 'yonetici')),
      bildirim_adresi TEXT,
      cihaz_id TEXT,
      kayit_zamani INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sarsintilar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bina_id INTEGER NOT NULL REFERENCES binalar(id),
      telefon_id INTEGER NOT NULL REFERENCES telefonlar(id),
      telefon_zamani INTEGER,
      sunucu_zamani INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alarmlar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bina_id INTEGER NOT NULL REFERENCES binalar(id),
      ilk_haber_zamani INTEGER NOT NULL,
      ikinci_haber_zamani INTEGER NOT NULL,
      karar_zamani INTEGER NOT NULL
    );

    -- Telefonun "alarm bende başladı" cevabı, gecikme buradan hesaplanır
    CREATE TABLE IF NOT EXISTS alarm_cevaplari (
      alarm_id INTEGER NOT NULL REFERENCES alarmlar(id),
      telefon_id INTEGER NOT NULL REFERENCES telefonlar(id),
      basladi_zamani INTEGER NOT NULL,
      PRIMARY KEY (alarm_id, telefon_id)
    );

    -- Ek hedef (M12)
    CREATE TABLE IF NOT EXISTS guvendeyim (
      alarm_id INTEGER NOT NULL REFERENCES alarmlar(id),
      telefon_id INTEGER NOT NULL REFERENCES telefonlar(id),
      zaman INTEGER NOT NULL,
      PRIMARY KEY (alarm_id, telefon_id)
    );
  `);

  // Bu sütunlar sonradan eklendi, eski veritabanı dosyasında yoksa oluşturulur
  if (!sutunVarMi(db, 'telefonlar', 'cihaz_id')) db.exec('ALTER TABLE telefonlar ADD COLUMN cihaz_id TEXT');
  if (!sutunVarMi(db, 'binalar', 'alarm_bekleme_sn')) db.exec(`ALTER TABLE binalar ADD COLUMN ${BEKLEME_SUTUNU}`);
  if (!sutunVarMi(db, 'binalar', 'esik_g')) db.exec(`ALTER TABLE binalar ADD COLUMN ${ESIK_SUTUNU}`);
  if (!sutunVarMi(db, 'binalar', 'ayar_zamani')) db.exec(`ALTER TABLE binalar ADD COLUMN ${AYAR_ZAMANI_SUTUNU}`);
  // cihaz_id boş olabilir, doluysa her cihaz bir kez kayıtlıdır
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS telefon_cihaz ON telefonlar (cihaz_id)');

  return db;
}

function sutunVarMi(db, tablo, sutun) {
  return db.prepare(`PRAGMA table_info(${tablo})`).all().some(({ name }) => name === sutun);
}

/** Bina koduna göre binayı bulur. Küçük harf ve boşluk sorun olmaz. Yoksa undefined döner. */
export function binaBul(db, kod) {
  if (typeof kod !== 'string') return undefined;
  return db
    .prepare(
      `SELECT id, ad, kod, alarm_bekleme_sn AS alarmBeklemeSn, esik_g AS esikG,
              MAX(olusturma_zamani, ayar_zamani) AS ayarZamani
       FROM binalar WHERE kod = ?`,
    )
    .get(kod.trim().toUpperCase());
}

/** Telefonu numarasına göre bulur, yoksa undefined döner. */
export function telefonBul(db, telefonId) {
  if (!Number.isInteger(telefonId)) return undefined;
  return db.prepare('SELECT id, bina_id, cihaz_id FROM telefonlar WHERE id = ?').get(telefonId);
}
