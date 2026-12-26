import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, Vibration, View } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { RENKLER } from '../src/renkler';

export default function Alarm() {
  const router = useRouter();

  // Ekran açık kaldıkça her saniye titre, çıkınca dur
  useEffect(() => {
    Vibration.vibrate(500);
    const zamanlayici = setInterval(() => Vibration.vibrate(500), 1000);
    return () => {
      clearInterval(zamanlayici);
      Vibration.cancel();
    };
  }, []);

  function kapat() {
    router.back();
  }

  return (
    <View style={stil.ekran}>
      <Text style={stil.baslik}>DEPREM{'\n'}UYARISI</Text>
      <Text style={stil.metin}>Çök, kapan, tutun</Text>
      <Dugme yazi="Kapat" onPress={kapat} />
    </View>
  );
}

const stil = StyleSheet.create({
  ekran: { flex: 1, justifyContent: 'center', padding: 24, gap: 32, backgroundColor: RENKLER.alarm },
  baslik: { fontSize: 48, fontWeight: '800', textAlign: 'center', color: '#FFFFFF' },
  metin: { fontSize: 28, textAlign: 'center', color: '#FFFFFF' },
});