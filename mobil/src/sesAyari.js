import { setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';

/**
 * expo-video, iPhone'da video her başladığında ya da durduğunda sessiz tuşunu devre dışı bırakır.
 * Sessizdeki telefon alarmda yine yalnızca titresin diye ayarı hemen ardından geri alırız.
 */
export function sessizAyariniKoru() {
  if (Platform.OS !== 'ios') return;
  setTimeout(() => setAudioModeAsync({ playsInSilentMode: false }).catch(console.warn), 100);
}
