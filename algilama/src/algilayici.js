import { AYARLAR } from './ayarlar.js';
import { sabitMi } from './sabitlik.js';
import { staLtaOrani } from './staLta.js';
import { sonSarsinti, yeterinceUzunMu } from './sure.js';
import { titresimHesapla, yercekimiBul } from './yercekimi.js';

/**
 * Bütün adımları birleştirir. Mobil uygulama sadece bunu kullanır.
 *
 * const algilayici = algilayiciOlustur();
 * const sonuc = algilayici.olcumEkle({ zaman, x, y, z });
 * if (sonuc.sarsinti) { ... sunucuya haber ver ... }
 *
 * @param {typeof AYARLAR} [ayarlar]
 */
export function algilayiciOlustur(ayarlar = AYARLAR) {
  let olcumler = []; // yerçekimini bulmak için son 1 saniye
  let titresimler = []; // sabitlik, oran ve süre için son 12 saniye
  let sonSabitZaman = null; // telefonun en son sabit göründüğü an

  function sifirla() {
    olcumler = [];
    titresimler = [];
    sonSabitZaman = null;
  }

  return {
    /**
     * Saniyede 50 kez çağrılır. Sarsıntı sürdükçe art arda true dönebilir,
     * aynı sarsıntıyı bir kez haber vermek çağıran tarafın işidir (M11).
     *
     * @param {{zaman: number, x: number, y: number, z: number}} olcum
     * @returns {{sabit: boolean, titresim: number, oran: number|null, sarsinti: boolean}}
     */
    olcumEkle(olcum) {
      // Bozuk ölçümler algoritmanın geçmişini veya grafiği kirletmesin.
      if (!olcum || ![olcum.zaman, olcum.x, olcum.y, olcum.z].every(Number.isFinite)) {
        sifirla();
        return { sabit: false, titresim: 0, oran: null, sarsinti: false };
      }
      const { zaman } = olcum;

      // Saat geri alınırsa, aynı zaman tekrarlanırsa veya sensör akışı kesilirse
      // eski verilerle kesintisiz bir pencere dolmuş gibi karar verme.
      const oncekiZaman = olcumler[olcumler.length - 1]?.zaman;
      if (oncekiZaman !== undefined && (
        zaman <= oncekiZaman || zaman - oncekiZaman > ayarlar.enFazlaOlcumBoslukMs
      )) {
        sifirla();
      }

      olcumler.push(olcum);
      eskileriAt(olcumler, zaman - ayarlar.yercekimiSuresiMs);

      const titresim = titresimHesapla(olcum, yercekimiBul(olcumler, ayarlar));
      titresimler.push({ zaman, titresim });
      eskileriAt(titresimler, zaman - ayarlar.saklamaSuresiMs);

      const sabit = sabitMi(titresimler, ayarlar);
      if (sabit) sonSabitZaman = zaman;

      const oran = staLtaOrani(titresimler, ayarlar);

      const sarsinti =
        oranYeterliMi(oran, ayarlar) &&
        yeterinceUzunMu(titresimler, ayarlar) &&
        oncesindeSabitMiydi(titresimler, sonSabitZaman, ayarlar);

      return { sabit, titresim, oran, sarsinti };
    },
  };
}

/** Oran eşiği aşıldı mı? Eşik henüz seçilmediyse (A5) hiçbir zaman aşılmaz. */
function oranYeterliMi(oran, ayarlar) {
  return oran !== null && ayarlar.oranEsigi !== null && oran >= ayarlar.oranEsigi;
}

/**
 * Sarsıntı başlayınca telefon artık sabit görünmez. Bu yüzden şu ana değil,
 * sarsıntının başladığı andan hemen öncesine bakılır.
 */
function oncesindeSabitMiydi(titresimler, sonSabitZaman, ayarlar) {
  if (sonSabitZaman === null) return false;
  const sarsinti = sonSarsinti(titresimler, ayarlar);
  if (sarsinti === null) return false;

  const sonZaman = titresimler[titresimler.length - 1].zaman;
  // Süresi yeterli eski bir sarsıntı, yeni eşik altı hareketle tekrar alarm üretmemeli.
  if (sonZaman - sarsinti.bitis > ayarlar.enFazlaBoslukMs) return false;

  const sabitlikFarki = sarsinti.baslangic - sonSabitZaman;
  // Sabitlik mutlaka sarsıntı başlamadan önce gerçekleşmiş olmalı.
  return sabitlikFarki >= 0 && sabitlikFarki <= ayarlar.sabitlikPayiMs;
}

/** Listenin başındaki, verilen andan eski kayıtları siler */
function eskileriAt(liste, sinir) {
  while (liste.length > 0 && liste[0].zaman < sinir) liste.shift();
}
