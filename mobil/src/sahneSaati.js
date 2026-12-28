const DURMA_MS = 500; // Video bu kadar ilerlemezse durmuş sayılır

/**
 * Alarm ekranında hangi saniyenin gösterileceğini tutar. Video akarken videonun süresi geçerlidir.
 * Video açılmazsa, durursa ya da hata verirse süre kaldığı yerden saatle ilerler ve resimler görünür.
 */
export function sahneSaatiKur(simdi = Date.now()) {
  let sonVideo = 0;
  let sonIlerleme = -Infinity;
  let kalinan = { saniye: 0, zaman: simdi };

  /** @returns {{saniye: number, videoAkiyor: boolean}} */
  return function oku({ videoSaniyesi, hata = false }, simdi = Date.now()) {
    // İlk 0,1 saniyede görüntü henüz gelmemiş olabilir, video o zaman gösterilmez
    if (videoSaniyesi !== sonVideo && videoSaniyesi > 0.1) sonIlerleme = simdi;
    sonVideo = videoSaniyesi;

    const videoAkiyor = !hata && simdi - sonIlerleme < DURMA_MS;
    if (videoAkiyor) kalinan = { saniye: videoSaniyesi, zaman: simdi };
    return { saniye: kalinan.saniye + (simdi - kalinan.zaman) / 1000, videoAkiyor };
  };
}
