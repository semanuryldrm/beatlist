/**
 * iPhone'lara ücretsiz ntfy uygulaması üzerinden bildirim yollar (ntfy.sh).
 * Uygulamamız kapalıyken iPhone'a kendimiz bildirim yollayamıyoruz, bunun için ücretli Apple hesabı gerekir.
 *
 * NTFY_KONU şifre gibidir, bilen herkes alarmları görür ve sahte alarm yollayabilir. Depoya yazılmaz.
 * Telefonlar "NTFY_KONU-BİNAKODU" konusuna abone olur.
 */
export async function ntfyYolla(binaKodu, alarm, { konu, uygulamaAdresi, getir = fetch }) {
  if (!konu) return;
  const mesaj = {
    topic: `${konu}-${binaKodu}`,
    title: 'DEPREM UYARISI',
    message: 'Çök, kapan, tutun',
    priority: 5,
    tags: ['rotating_light'],
  };
  // Bildirime dokununca Expo Go'daki uygulamamız alarm ekranıyla açılır
  if (uygulamaAdresi) mesaj.click = `${uygulamaAdresi.replace(/\/+$/, '')}/--/alarm`;

  try {
    const cevap = await getir('https://ntfy.sh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mesaj),
      signal: AbortSignal.timeout(10_000),
    });
    await cevap.arrayBuffer();
    if (!cevap.ok) console.error(`Alarm ${alarm.id}: ntfy yollanamadı, cevap ${cevap.status}`);
  } catch (hata) {
    console.error(`Alarm ${alarm.id}: ntfy yollanamadı:`, hata.message);
  }
}
