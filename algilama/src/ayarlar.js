// Algılamanın bütün ayarları bu dosyada durur.
// Eşikler tahminle değil, kayitlar/ klasöründeki verilere bakılarak seçilir.

export const AYARLAR = {
  // Saniyede 50 ölçüm (50 Hz), yani 20 milisaniyede bir
  olcumAraligiMs: 20,

  // Ölçüm akışı bu kadar kesilirse geçmiş sıfırlanır (başlangıç toleransı).
  // Sarsıntı içindeki sakin aralıklardan farklı olarak sensör verisinin yokluğunu ölçer.
  enFazlaOlcumBoslukMs: 300,

  // Yerçekimi son 1 saniyedeki ölçümlerin ortanca değerinden bulunur
  yercekimiSuresiMs: 1000,

  // STA: son 1 saniye, LTA: son 10 saniye
  staSuresiMs: 1000,
  ltaSuresiMs: 10000,

  // LTA bundan küçükse bu değer kullanılır (g), sıfıra bölmeyi önler
  enKucukLta: 0.001,

  // Titreşim en az bu kadar sürmeli
  enAzSureMs: 1000,

  // Bundan kısa sakin aralar aynı sarsıntının devamı sayılır
  enFazlaBoslukMs: 300,

  // YAPILACAK (A5): ilk değerleri kayıtlara göre seç
  // YAPILACAK (A7): son değerleri deprem tablasında ayarla
  oranEsigi: null,
  titresimEsigi: null,

  // Titreşim 3 saniye boyunca 0.02 g'nin altında kalırsa telefon "sabit" sayılır.
  // Bunlar başlangıç değerleri, kayıtlara bakınca değişebilir.
  sabitlikSuresiMs: 3000,
  sabitlikEsigi: 0.02,

  // Telefon, sarsıntı başlamadan en fazla bu kadar önce sabit olmalı.
  // Sarsıntı yavaş büyürse titresimEsigi aşılmadan önce sabitlik bozulur, bu pay onun içindir.
  // Başlangıç değeri, kayıtlara bakınca değişebilir.
  sabitlikPayiMs: 2000,

  // Algılayıcı bundan eski titreşimleri unutur. LTA'nın dolması için 10 saniyeden uzun olmalı.
  saklamaSuresiMs: 12000,
};
