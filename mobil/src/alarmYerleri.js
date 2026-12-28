// Videodaki sıra ve süre. Videoda yazı yok, yazılar buradan gelir.
// Sıra ya da süre değişirse assets/alarm/sahneler.mp4 de yeniden hazırlanmalı.
export const YER_SURESI = 2; // saniye
export const GECIS_SURESI = 0.45; // Kamera her yerin son 0,45 saniyesinde sıradakine döner

// resim: video akmıyorken gösterilir
// dua: yazılışlar Diyanet Haber ve TDV İslâm Ansiklopedisi'nden alındı
export const YERLER = [
  {
    yer: 'OTURMA ODASI',
    yap: 'Koltuğun yanına çök',
    kacin: 'Dolaptan uzak dur',
    dua: 'Bismillâhirrahmânirrahîm',
    resim: require('../assets/alarm/oturma.jpg'),
  },
  {
    yer: 'MUTFAK',
    yap: 'Sağlam masa altına gir',
    kacin: 'Buzdolabından uzak dur',
    dua: 'Allahümme salli alâ Muhammed',
    resim: require('../assets/alarm/mutfak.jpg'),
  },
  {
    yer: 'YATAK ODASI',
    yap: 'Yatağın yanına çök',
    kacin: 'Camdan uzak dur',
    dua: "Hasbunallahü ve ni'mel-vekîl",
    resim: require('../assets/alarm/yatak.jpg'),
  },
  {
    yer: 'ÇOCUK ODASI',
    yap: 'Sağlam masa altına gir',
    kacin: 'Raflardan uzak dur',
    dua: 'Yâ Hafîz',
    resim: require('../assets/alarm/cocuk.jpg'),
  },
  {
    yer: 'KORİDOR',
    yap: 'İç duvarın dibine çök',
    kacin: 'Asansöre, merdivene koşma',
    dua: 'Lâ havle velâ kuvvete illâ billâh',
    resim: require('../assets/alarm/koridor.jpg'),
  },
  {
    yer: 'OKUL, İŞ YERİ',
    yap: 'Sağlam sıra altına gir',
    kacin: 'Camdan uzak dur',
    dua: 'Lâ ilâhe illallah',
    resim: require('../assets/alarm/okul.jpg'),
  },
  {
    yer: 'MARKET, DÜKKÂN',
    yap: 'Raflardan uzağa çök',
    kacin: 'Raflardan ürün düşer',
    dua: 'Estağfirullah',
    resim: require('../assets/alarm/market.jpg'),
  },
  {
    yer: 'DIŞARISI',
    yap: 'Açık alana çök',
    kacin: 'Bina ve direkten uzak dur',
    dua: 'Allahüekber',
    resim: require('../assets/alarm/disari.jpg'),
  },
];

/** Verilen saniyede ekranda hangi yer olduğunu bulur. Yazı, dönüşün ortasında değişir. */
export function yerSirasi(saniye) {
  return Math.floor((saniye + GECIS_SURESI / 2) / YER_SURESI) % YERLER.length;
}
