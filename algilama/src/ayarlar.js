// Algılamanın bütün ayarları bu dosyada durur.
// Eşiklerin doğrulaması kayitlar/ klasöründeki gerçek verilerle yapılır.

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
  enAzSureMs: 1500,

  // Bundan kısa sakin aralar aynı sarsıntının devamı sayılır.
  // A7: 300'den 450'ye çıktı, hafif sallamada titreşim ara ara eşiğin altına iniyor.
  enFazlaBoslukMs: 450,

  // A5: 21 kayda göre önerilen ilk değerler; K1/K2'nin kalibrasyon deneyi.
  // Bu dalda bulunan 6 CSV ile doğrulandı; diğer 15 kayıt ve A7 bekleniyor.
  // YAPILACAK (A7): son değerleri deprem tablasında ayarla
  oranEsigi: 3,
  titresimEsigi: 0.08,

  // Yerçekimi çıkarıldıktan sonraki 2 g üzeri titreşim, olası sert darbedir.
  // Son darbeSuresiMs içinde böyle bir ölçüm varsa alarm verilmez.
  darbeEsigi: 2,
  darbeSuresiMs: 3000,

  // A7: son enAzSureMs içinde ortanca titreşim, en yüksek titreşimin en az bu kadarı
  // olmalı. Sallamada sağlanır, 2 g'nin altında kalan art arda vuruşlarda sağlanmaz.
  enAzSureklilik: 0.3,

  // Titreşim 3 saniye boyunca 0.07 g'nin altında kalırsa telefon "sabit" sayılır.
  // Bunlar başlangıç değerleri, kayıtlara bakınca değişebilir.
  sabitlikSuresiMs: 3000,
  sabitlikEsigi: 0.07,

  // Son sabit yönüne göre bundan fazla eğilme (derece), yeniden sabit kalana
  // kadar alarmı engeller; telefonu ele alma/düşürme gibi hareketleri elemek için.
  enFazlaAci: 20,

  // Telefon, sarsıntı veya kesintisiz hafif titreşim başlamadan önce sabit olmalı.
  sabitlikPayiMs: 2000,

  // Hafif titreşim kesintisiz güçleniyorsa en fazla 6 saniyelik öncül kabul edilir.
  // Bu ek süre geçici; farklı gerçek kayıtlarla doğrulanmalı.
  enFazlaHafifTitresimMs: 6000,

  // Algılayıcı bundan eski titreşimleri unutur. LTA'nın dolması için 10 saniyeden uzun olmalı.
  saklamaSuresiMs: 12000,
};
