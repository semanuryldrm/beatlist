// Ses bu aralıkla yoklanır, durmuşsa yeniden başlatılır
const YOKLAMA_MS = 1000;

/**
 * Alarm sesini başlatır ve durdurulana kadar çalar tutar. Ses dosyası geç açılırsa ya da
 * telefon sesi yarıda keserse bir saniye içinde yeniden dener.
 * @param {object} oynatici expo-audio oynatıcısı
 * @param {() => Promise<void>} sesiHazirla çalmadan önce telefonun ses ayarını yapar
 * @returns {() => void} sesi durduran fonksiyon
 */
export function alarmSesiniCal(oynatici, sesiHazirla) {
  let acik = true;
  let zamanlayici;
  oynatici.loop = true;
  sesiHazirla()
    .catch(console.warn) // Ayar yapılamasa da ses denenir
    .finally(() => {
      if (!acik) return;
      oynatici.play();
      zamanlayici = setInterval(() => {
        if (!oynatici.playing) oynatici.play();
      }, YOKLAMA_MS);
    });
  return () => {
    acik = false;
    clearInterval(zamanlayici);
    try {
      oynatici.pause();
    } catch {
      // Ekran kapanırken oynatıcı zaten silinmişse ses de durmuştur
    }
  };
}
