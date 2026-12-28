import { Expo } from 'expo-server-sdk';

const expo = new Expo();

/**
 * Binadaki Android telefonlara Expo üzerinden yüksek öncelikli alarm yollar.
 * Başlık ve metin bilerek yok: olsaydı uygulama kapalıyken bildirimi Android kendisi gösterir, bizim kodumuz
 * çalışmazdı. Yalnız veri gidince mobil/modules/deprem-alarmi çalışır ve alarmı tam ekran açar.
 * Hata olursa terminale yazar, sunucuyu durdurmaz.
 * @param {string[]} bildirimAdresleri
 * @param {{id: number, kararZamani: number}} alarm
 * @param istemci testte sahtesi verilir
 */
export async function pushYolla(bildirimAdresleri, alarm, istemci = expo) {
  const mesajlar = bildirimAdresleri.filter((adres) => Expo.isExpoPushToken(adres)).map((adres) => ({
    to: adres,
    priority: 'high',
    ttl: 60, // Telefon o an çevrimdışıysa saatler sonra eski alarm gelmesin
    data: { alarmId: alarm.id, kararZamani: alarm.kararZamani },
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
