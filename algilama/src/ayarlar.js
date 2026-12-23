// Algılamanın bütün ayarları bu dosyada durur.
// Eşikler tahminle değil, kayitlar/ klasöründeki verilere bakılarak seçilir.

export const AYARLAR = {
  // Saniyede 50 ölçüm (50 Hz), yani 20 milisaniyede bir
  olcumAraligiMs: 20,

  // STA: son 1 saniye, LTA: son 10 saniye
  staSuresiMs: 1000,
  ltaSuresiMs: 10000,

  // Titreşim en az bu kadar sürmeli
  enAzSureMs: 1000,

  // YAPILACAK (A5): ilk değerleri kayıtlara göre seç
  // YAPILACAK (A7): son değerleri deprem tablasında ayarla
  oranEsigi: null,
  titresimEsigi: null,

  // YAPILACAK (A2): telefon ne kadar hareketsiz kalınca "sabit" sayılacak?
  sabitlikSuresiMs: null,
  sabitlikEsigi: null,
};
