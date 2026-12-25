import { Expo } from 'expo-server-sdk';

const expo = new Expo();

/**
 * Binadaki Android telefonlara Expo üzerinden yüksek öncelikli bildirim yollar.
 * Hata olursa terminale yazar, sunucuyu durdurmaz.
 * @param {string[]} bildirimAdresleri
 * @param {{id: number}} alarm
 * @param istemci testte sahtesi verilir
 */
export async function pushYolla(bildirimAdresleri, alarm, istemci = expo) {
  const mesajlar = bildirimAdresleri.filter((adres) => Expo.isExpoPushToken(adres)).map((adres) => ({
    to: adres,
    title: 'DEPREM UYARISI',
    body: 'Çök, kapan, tutun',
    priority: 'high',
    sound: 'default',
    channelId: 'alarm', // mobil/src/bildirim.js içindeki kanalla aynı olmalı
    ttl: 60, // Telefon o an çevrimdışıysa saatler sonra eski alarm gelmesin
    data: { alarmId: alarm.id },
  }));

  for (const grup of istemci.chunkPushNotifications(mesajlar)) {
    try {
      const sonuclar = await istemci.sendPushNotificationsAsync(grup);
      for (const sonuc of sonuclar) {
        if (sonuc.status === 'error') console.error('Push hatası:', sonuc.message);
      }
    } catch (hata) {
      console.error('Push yollanamadı:', hata.message);
    }
  }
}
