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

/** Android telefonun push adresini verir. iPhone'da null döner. */
export async function bildirimAdresiAl() {
  // YAPILACAK (M9)
  return null;
}
