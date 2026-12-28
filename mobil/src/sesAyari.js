import { setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';
import { Platform } from 'react-native';

/** Alarm sesinden hemen önce çağrılır. Sessizdeki telefonda ses çalmaz, bu telefonlar yalnızca titrer. */
export async function alarmSesAyariniYap() {
  await setAudioModeAsync({ playsInSilentMode: false });
  // Önceki alarm kapanırken iPhone'un ses oturumu da kapanır, açık olduğundan emin oluruz
  if (Platform.OS === 'ios') await setIsAudioActiveAsync(true);
}

/**
 * expo-video, iPhone'da video her başladığında ya da durduğunda sessiz tuşunu devre dışı bırakır.
 * Sessizdeki telefon alarmda yine yalnızca titresin diye ayarı hemen ardından geri alırız.
 */
export function sessizAyariniKoru() {
  if (Platform.OS !== 'ios') return;
  setTimeout(() => setAudioModeAsync({ playsInSilentMode: false }).catch(console.warn), 100);
}
