// Videodaki sıra ve süre. Videoda yazı yok, yazılar buradan gelir.
// Sıra ya da süre değişirse assets/alarm/sahneler.mp4 de yeniden hazırlanmalı.
export const YER_SURESI = 2; // saniye
export const GECIS_SURESI = 0.45; // Kamera her yerin son 0,45 saniyesinde sıradakine döner

// resim: video açılana kadar ya da açılmazsa gösterilir
export const YERLER = [
  {
    yer: 'OTURMA ODASI',
    yap: 'Koltuğun yanına çök',
    kacin: 'Dolaptan uzak dur',
    resim: require('../assets/alarm/oturma.jpg'),
  },
  {
    yer: 'MUTFAK',
    yap: 'Masanın altına gir',
    kacin: 'Buzdolabından uzak dur',
    resim: require('../assets/alarm/mutfak.jpg'),
  },
  {
    yer: 'YATAK ODASI',
    yap: 'Yatağın yanına çök',
    kacin: 'Camdan uzak dur',
    resim: require('../assets/alarm/yatak.jpg'),
  },
  {
    yer: 'ÇOCUK ODASI',
    yap: 'Masanın altına gir',
    kacin: 'Raflardan uzak dur',
    resim: require('../assets/alarm/cocuk.jpg'),
  },
  {
    yer: 'KORİDOR',
    yap: 'İç duvarın dibine çök',
    kacin: 'Asansöre, merdivene koşma',
    resim: require('../assets/alarm/koridor.jpg'),
  },
  {
    yer: 'OKUL, İŞ YERİ',
    yap: 'Sıranın altına gir',
    kacin: 'Camdan uzak dur',
    resim: require('../assets/alarm/okul.jpg'),
  },
  {
    yer: 'MARKET, DÜKKÂN',
    yap: 'Raflardan uzağa çök',
    kacin: 'Raflardan ürün düşer',
    resim: require('../assets/alarm/market.jpg'),
  },
  {
    yer: 'DIŞARISI',
    yap: 'Açık alana çök',
    kacin: 'Bina ve direkten uzak dur',
    resim: require('../assets/alarm/disari.jpg'),
  },
];

/** Verilen saniyede ekranda hangi yer olduğunu bulur. Yazı, dönüşün ortasında değişir. */
export function yerSirasi(saniye) {
  return Math.floor((saniye + GECIS_SURESI / 2) / YER_SURESI) % YERLER.length;
}
