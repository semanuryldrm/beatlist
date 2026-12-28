/**
 * BeatList kapalıyken iPhone'a uyarı: ücretsiz Bark uygulaması. Sessizdeyken de 30 saniye çalar.
 * Her iPhone'un Bark'ta kendi anahtarı vardır. Anahtarı bilen o telefonu çaldırabilir, depoya yazılmaz.
 * Hata olursa terminale yazar, sunucuyu durdurmaz. Biçim: https://github.com/Finb/bark-server
 */
export async function barkYolla({ adres, anahtarlar, sureMs }) {
  await Promise.all(
    anahtarlar.map(async (anahtar, sira) => {
      try {
        const cevap = await fetch(adres, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({
            device_key: anahtar,
            title: 'DEPREM UYARISI',
            body: 'Çök, kapan, tutun',
            level: 'critical', // Sessizde ve odak modunda da çalar
            volume: '10', // 0-10
            call: '1', // 30 saniye çalar
            sound: 'alarm',
          }),
          signal: AbortSignal.timeout(sureMs),
        });
        await cevap.arrayBuffer(); // Cevap okunmazsa bağlantı açık kalır
        if (!cevap.ok) console.error(`Bark: ${sira + 1}. iPhone'a yollanamadı, cevap ${cevap.status}`);
      } catch (hata) {
        console.error(`Bark: ${sira + 1}. iPhone'a yollanamadı:`, hata.message);
      }
    }),
  );
}
