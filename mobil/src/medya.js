import { Asset } from 'expo-asset';

const DOSYALAR = {
  alarmSesi: require('../assets/alarm.wav'),
  alarmVideosu: require('../assets/alarm/sahneler.mp4'),
};
const inenler = {};

/**
 * Expo Go'da ses ve video bilgisayardan internetle gelir. Alarm anında beklemesin diye
 * uygulama açılınca telefona indirilir, önce ses. APK'da dosyalar zaten telefondadır.
 */
export async function medyayiIndir() {
  for (const [ad, dosya] of Object.entries(DOSYALAR)) {
    const varlik = Asset.fromModule(dosya);
    if (!varlik.uri.startsWith('http')) continue;
    await varlik.downloadAsync();
    if (varlik.localUri) inenler[ad] = { uri: varlik.localUri };
  }
}

/** Dosya telefona indiyse oradaki adresini, inmediyse uygulamadaki kaynağını verir. */
export const medya = (ad) => inenler[ad] ?? DOSYALAR[ad];
