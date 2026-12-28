import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Uygulama açıkken de bildirim görünsün
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Bildirim izni ister. İzin verildiyse true döner. */
export async function bildirimIzniIste() {
  // Android 13 ve sonrası, kanal açılmadan izin penceresini göstermez
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('alarm', {
      name: 'Deprem alarmı',
      importance: Notifications.AndroidImportance.MAX,
    });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

/** Telefonun kendi içinden bildirim gösterir, internet gerekmez. */
export async function yerelBildirimGoster(baslik, metin) {
  await Notifications.scheduleNotificationAsync({
    content: { title: baslik, body: metin, sound: 'default' },
    trigger: Platform.OS === 'android' ? { channelId: 'alarm' } : null,
  });
}

let kayitliAdres = null;

/**
 * Android telefonun push adresini verir. iPhone'da ve Expo Go'da null döner.
 * Adres alınamazsa da null döner, binaya katılma bu yüzden durmaz.
 */
export async function bildirimAdresiAl() {
  if (Platform.OS !== 'android' || isRunningInExpoGo()) return null;
  if (kayitliAdres) return kayitliAdres;

  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const adres = await Promise.race([
      Notifications.getExpoPushTokenAsync({ projectId }),
      new Promise((_, reddet) => setTimeout(() => reddet(new Error('Süre doldu')), 5000)),
    ]);
    kayitliAdres = adres.data;
    return kayitliAdres;
  } catch (hata) {
    console.warn('Bildirim adresi alınamadı:', hata.message);
    return null;
  }
}
