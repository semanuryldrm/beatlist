import { DatabaseSync } from 'node:sqlite';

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
      olusturma_zamani INTEGER NOT NULL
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

  // Bu sütun sonradan eklendi, eski veritabanı dosyasında yoksa oluşturulur
  const sutunlar = db.prepare('PRAGMA table_info(telefonlar)').all();
  if (!sutunlar.some((sutun) => sutun.name === 'cihaz_id')) {
    db.exec('ALTER TABLE telefonlar ADD COLUMN cihaz_id TEXT');
  }
  // cihaz_id boş olabilir, doluysa her cihaz bir kez kayıtlıdır
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS telefon_cihaz ON telefonlar (cihaz_id)');

  return db;
}

/** Bina koduna göre binayı bulur. Küçük harf ve boşluk sorun olmaz. Yoksa undefined döner. */
export function binaBul(db, kod) {
  if (typeof kod !== 'string') return undefined;
  return db.prepare('SELECT id, ad, kod FROM binalar WHERE kod = ?').get(kod.trim().toUpperCase());
}

/** Telefonu numarasına göre bulur, yoksa undefined döner. */
export function telefonBul(db, telefonId) {
  if (!Number.isInteger(telefonId)) return undefined;
  return db.prepare('SELECT id, bina_id, cihaz_id FROM telefonlar WHERE id = ?').get(telefonId);
}
