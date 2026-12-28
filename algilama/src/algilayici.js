import { AYARLAR } from './ayarlar.js';
import { sabitMi } from './sabitlik.js';
import { staLtaOrani } from './staLta.js';
import { sonSarsinti, yeterinceUzunMu } from './sure.js';
import { aciBul, titresimHesapla, yercekimiBul } from './yercekimi.js';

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

  let sabitYon = null; // telefon en son sabitken yerçekiminin yönü
  let yonDegisti = false; // o andan sonra telefon belirgin eğildi mi
  let oranYettigiZaman = null; // titreşim sürerken oranın eşiği en son aştığı an

  function sifirla() {
    olcumler = [];
    titresimler = [];
    sonSabitZaman = null;
    sabitYon = null;
    yonDegisti = false;
    oranYettigiZaman = null;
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

      // Saat geri alınırsa veya sensör akışı kesilirse eski verilerle karar verme.
      // Aynı milisaniyede gelen ölçümler normaldir; geçmişi koru.
      const oncekiZaman = olcumler[olcumler.length - 1]?.zaman;
      if (oncekiZaman !== undefined && (
        zaman < oncekiZaman || zaman - oncekiZaman > ayarlar.enFazlaOlcumBoslukMs
      )) {
        sifirla();
      }

      olcumler.push(olcum);
      eskileriAt(olcumler, zaman - ayarlar.yercekimiSuresiMs);

      const yercekimi = yercekimiBul(olcumler, ayarlar);
      const titresim = titresimHesapla(olcum, yercekimi);
      titresimler.push({ zaman, titresim });
      eskileriAt(titresimler, zaman - ayarlar.saklamaSuresiMs);

      const sabit = sabitMi(titresimler, ayarlar);
      if (sabit && aciBul(yercekimi, yercekimi) !== null) {
        sonSabitZaman = zaman;
        sabitYon = yercekimi;
        yonDegisti = false;
      } else if (sabitYon !== null) {
        const aci = aciBul(yercekimi, sabitYon);
        if (aci === null || aci - ayarlar.enFazlaAci > 1e-9) yonDegisti = true;
      }

      const oran = staLtaOrani(titresimler, ayarlar);

      // Sallama sürdükçe LTA da büyür ve oran 1-2 saniyede eşiğin altına iner.
      // Aynı titreşim içinde oran bir kez yettiyse o titreşim bitene kadar yeterli say.
      const suanki = sonSarsinti(titresimler, ayarlar);
      if (suanki !== null && oranYeterliMi(oran, ayarlar)) oranYettigiZaman = zaman;
      const oranYetti = suanki !== null && oranYettigiZaman !== null &&
        oranYettigiZaman >= suanki.baslangic;

      const sarsinti =
        sabitYon !== null &&
        !yonDegisti &&
        !darbeVarMi(titresimler, ayarlar) &&
        oranYetti &&
        yeterinceUzunMu(titresimler, ayarlar) &&
        surekliMi(titresimler, ayarlar) &&
        oncesindeSabitMiydi(titresimler, sonSabitZaman, ayarlar);

      return { sabit, titresim, oran, sarsinti };
    },
  };
}

/** Son birkaç saniyede vurma veya düşme kadar sert bir darbe oldu mu? */
function darbeVarMi(titresimler, ayarlar) {
  const sonZaman = titresimler[titresimler.length - 1].zaman;
  return titresimler.some(({ zaman, titresim }) =>
    zaman >= sonZaman - ayarlar.darbeSuresiMs && titresim > ayarlar.darbeEsigi);
}

/**
 * Sallamada titreşim süre boyunca birbirine yakın büyüklüktedir. Art arda vurmada
 * ise birkaç yüksek tepe ve aralarında sakinlik vardır, yani ortanca değer tepenin
 * çok altında kalır. Oran kullanıldığı için vuruşun sert ya da hafif olması fark etmez.
 */
function surekliMi(titresimler, ayarlar) {
  const sonZaman = titresimler[titresimler.length - 1].zaman;
  const degerler = titresimler
    .filter(({ zaman }) => zaman > sonZaman - ayarlar.enAzSureMs)
    .map(({ titresim }) => titresim)
    .sort((a, b) => a - b);
  const ortanca = degerler[Math.floor(degerler.length / 2)];
  const tepe = degerler[degerler.length - 1];
  return ortanca >= ayarlar.enAzSureklilik * tepe;
}

/** Oran eşiği aşıldı mı? Eşik null ise hiçbir zaman aşılmaz. */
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
  if (sabitlikFarki >= 0 && sabitlikFarki <= ayarlar.sabitlikPayiMs) return true;

  // Kuvvetli eşik aşılmadan önce sabitlik hafif titreşimle bozulmuş olabilir.
  // Yalnızca aynı, kesintisiz (enFazlaBoslukMs toleranslı) titreşim dizisinin başına bak.
  // Kuvvetli eşik ve 1,5 saniye şartı aynen korunuyor.
  const hafif = sonSarsinti(titresimler, { ...ayarlar, titresimEsigi: ayarlar.sabitlikEsigi });
  if (hafif === null || hafif.baslangic > sarsinti.baslangic || hafif.bitis < sarsinti.bitis) return false;
  const onculSure = sarsinti.baslangic - hafif.baslangic;
  const onculSabitlikFarki = hafif.baslangic - sonSabitZaman;
  return onculSure <= ayarlar.enFazlaHafifTitresimMs &&
    onculSabitlikFarki >= 0 && onculSabitlikFarki <= ayarlar.sabitlikPayiMs;
}

/** Listenin başındaki, verilen andan eski kayıtları siler */
function eskileriAt(liste, sinir) {
  while (liste.length > 0 && liste[0].zaman < sinir) liste.shift();
}
