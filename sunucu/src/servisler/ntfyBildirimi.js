/**
 * Uygulama kapalıyken de uyarı gelsin diye alarmı ücretsiz ntfy uygulamasına yollar (Android ve iPhone).
 * Telefonlar ntfy'de "NTFY_KONU-BİNAKODU" konusuna abone olur, örneğin gizli-BEAT26.
 *
 * Konu şifre gibidir, bilen herkes alarmları görür ve sahte alarm yollayabilir. Depoya yazılmaz.
 * Konu boşsa bir şey yollanmaz. Hata olursa terminale yazar, sunucuyu durdurmaz.
 */
export async function ntfyYolla(binaKodu, { adres, konu, sureMs }) {
  if (!konu) return;
  try {
    const cevap = await fetch(adres, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: `${konu}-${binaKodu}`,
        title: 'DEPREM UYARISI',
        message: 'Çök, kapan, tutun',
        priority: 5, // En yüksek öncelik, Android'de kapatılana kadar çalması buna bağlı
        tags: ['rotating_light'],
      }),
      signal: AbortSignal.timeout(sureMs),
    });
    await cevap.arrayBuffer(); // Cevap okunmazsa bağlantı açık kalır
    if (!cevap.ok) console.error('ntfy bildirimi yollanamadı, cevap:', cevap.status);
  } catch (hata) {
    console.error('ntfy bildirimi yollanamadı:', hata.message);
  }
}
