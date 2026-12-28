const BOS = { esikG: null, alarmBeklemeSn: null };

/**
 * Binanın ortak ayarlarını tutar. Ayar canlı bağlantıdan, okuma ya da kaydetme cevabından gelir.
 * Sunucu her değişiklikte ayarZamani'ni büyütür. Geç kalan eski cevap bu sayede yenisini ezmez.
 */
export function ayarDeposuKur() {
  let bina = null;
  let ayar = BOS;
  let sonZaman = -Infinity;
  const dinleyenler = new Set();

  function degistir(yeni) {
    if (yeni.esikG === ayar.esikG && yeni.alarmBeklemeSn === ayar.alarmBeklemeSn) return;
    ayar = yeni;
    dinleyenler.forEach((haberVer) => haberVer());
  }

  return {
    getir: () => ayar,

    dinle(haberVer) {
      dinleyenler.add(haberVer);
      return () => dinleyenler.delete(haberVer);
    },

    /** Telefonun binasını seçer. Bina değiştiyse eskisinin ayarı silinir. */
    binaSec(kod) {
      if (kod === bina) return;
      bina = kod;
      sonZaman = -Infinity;
      degistir(BOS);
    },

    /** Başka binanın ya da elimizdekinden eski olan ayarı uygulamaz. */
    uygula(kod, { esikG = null, alarmBeklemeSn = null, ayarZamani }) {
      if (kod !== bina || !(ayarZamani >= sonZaman)) return;
      sonZaman = ayarZamani;
      degistir({ esikG, alarmBeklemeSn });
    },
  };
}
