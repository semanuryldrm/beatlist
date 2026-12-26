import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, Vibration, View } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { RENKLER } from '../src/renkler';

export default function Alarm() {
  const router = useRouter();
  const player = useAudioPlayer(require('../assets/alarm.wav'));

  // Ekran açık kaldıkça ses çalar ve titrer, çıkınca ikisi de durur
  useEffect(() => {
    let acik = true;
    player.loop = true;
    // Sessizdeki telefonda ses çalmaz, bu telefonlar yalnızca titrer
    setAudioModeAsync({ playsInSilentMode: false })
      .catch(console.warn)
      .finally(() => {
        if (acik) player.play();
      });
    Vibration.vibrate(500);
    const zamanlayici = setInterval(() => Vibration.vibrate(500), 1000);
    return () => {
      acik = false;
      clearInterval(zamanlayici);
      Vibration.cancel();
      try {
        player.pause();
      } catch {
        // Ekran kapanırken oynatıcı zaten silinmişse ses de durmuştur
      }
    };
  }, [player]);

  return (
    <View style={stil.ekran}>
      <Text style={stil.baslik}>DEPREM{'\n'}UYARISI</Text>
      <Text style={stil.metin}>ÇÖK{'\n'}KAPAN{'\n'}TUTUN</Text>
      <Dugme yazi="Kapat" onPress={() => router.back()} />
    </View>
  );
}

const stil = StyleSheet.create({
  ekran: { flex: 1, justifyContent: 'center', padding: 24, gap: 32, backgroundColor: RENKLER.alarm },
  baslik: { fontSize: 48, fontWeight: '800', textAlign: 'center', color: '#FFFFFF' },
  metin: { fontSize: 44, fontWeight: '700', textAlign: 'center', color: '#FFFFFF' },
});
