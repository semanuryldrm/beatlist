import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { RENKLER } from '../src/renkler';

export default function Alarm() {
  const router = useRouter();

  // YAPILACAK (M6): ses, titreşim ve "Çök, kapan, tutun" adımları
  return (
    <View style={stil.ekran}>
      <Text style={stil.baslik}>DEPREM{'\n'}UYARISI</Text>
      <Text style={stil.metin}>Çök, kapan, tutun</Text>
      <Dugme yazi="Kapat" onPress={() => router.back()} />
    </View>
  );
}

const stil = StyleSheet.create({
  ekran: { flex: 1, justifyContent: 'center', padding: 24, gap: 32, backgroundColor: RENKLER.alarm },
  baslik: { fontSize: 48, fontWeight: '800', textAlign: 'center', color: '#FFFFFF' },
  metin: { fontSize: 28, textAlign: 'center', color: '#FFFFFF' },
});
