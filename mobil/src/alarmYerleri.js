// Videodaki sıra ve süre. Videoda yazı yok, yazılar buradan gelir.
// Sıra ya da süre değişirse assets/alarm/sahneler.mp4 de yeniden hazırlanmalı.
export const YER_SURESI = 2; // saniye
export const GECIS_SURESI = 0.45; // Kamera her yerin son 0,45 saniyesinde sıradakine döner

// resim: video akmıyorken gösterilir
// bas: kişinin başının resimdeki yeri (0-1), dua baloncuğu buradan çıkar
export const YERLER = [
  {
    yer: 'OTURMA ODASI',
    yap: 'Koltuğun yanına çök',
    kacin: 'Dolaptan uzak dur',
    bas: { x: 0.37, y: 0.595 },
    resim: require('../assets/alarm/oturma.jpg'),
  },
  {
    yer: 'MUTFAK',
    yap: 'Sağlam masa altına gir',
    kacin: 'Buzdolabından uzak dur',
    bas: { x: 0.23, y: 0.605 },
    resim: require('../assets/alarm/mutfak.jpg'),
  },
  {
    yer: 'YATAK ODASI',
    yap: 'Yatağın yanına çök',
    kacin: 'Camdan uzak dur',
    bas: { x: 0.24, y: 0.625 },
    resim: require('../assets/alarm/yatak.jpg'),
  },
  {
    yer: 'ÇOCUK ODASI',
    yap: 'Sağlam masa altına gir',
    kacin: 'Raflardan uzak dur',
    bas: { x: 0.25, y: 0.61 },
    resim: require('../assets/alarm/cocuk.jpg'),
  },
  {
    yer: 'KORİDOR',
    yap: 'İç duvarın dibine çök',
    kacin: 'Asansöre, merdivene koşma',
    bas: { x: 0.21, y: 0.58 },
    resim: require('../assets/alarm/koridor.jpg'),
  },
  {
    yer: 'OKUL, İŞ YERİ',
    yap: 'Sağlam sıra altına gir',
    kacin: 'Camdan uzak dur',
    bas: { x: 0.21, y: 0.605 },
    resim: require('../assets/alarm/okul.jpg'),
  },
  {
    yer: 'MARKET, DÜKKÂN',
    yap: 'Raflardan uzağa çök',
    kacin: 'Raflardan ürün düşer',
    bas: { x: 0.38, y: 0.6 },
    resim: require('../assets/alarm/market.jpg'),
  },
  {
    yer: 'DIŞARISI',
    yap: 'Açık alana çök',
    kacin: 'Bina ve direkten uzak dur',
    bas: { x: 0.42, y: 0.62 },
    resim: require('../assets/alarm/disari.jpg'),
  },
];

// Kişinin baloncuğunda yazar. Her yerde biri çıkar, her turda bir kayar. Yazılışlar Diyanet Haber ve
// TDV İslâm Ansiklopedisi'nden alındı
export const DUALAR = [
  'Bismillâhirrahmânirrahîm',
  'Allahümme salli\nalâ Muhammed',
  "Hasbunallahü ve\nni'mel-vekîl",
  'Yâ Hafîz',
  'Lâ havle velâ kuvvete\nillâ billâh',
  'Lâ ilâhe illallah',
  'Estağfirullah',
  'Allahüekber',
];

/** Verilen saniyede ekranda hangi yer olduğunu bulur. Yazı, dönüşün ortasında değişir. */
export function yerSirasi(saniye) {
  return Math.floor((saniye + GECIS_SURESI / 2) / YER_SURESI) % YERLER.length;
}
