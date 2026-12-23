import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RENKLER } from '../src/renkler';

/** Bütün ekranların ortak çerçevesi. */
export function Ekran({ baslik, aciklama, children }) {
  return (
    <SafeAreaView style={stil.ekran} edges={['bottom', 'left', 'right']}>
      <Text style={stil.baslik}>{baslik}</Text>
      {aciklama ? <Text style={stil.aciklama}>{aciklama}</Text> : null}
      <View style={stil.icerik}>{children}</View>
    </SafeAreaView>
  );
}

const stil = StyleSheet.create({
  ekran: { flex: 1, padding: 24, backgroundColor: RENKLER.zemin },
  baslik: { fontSize: 28, fontWeight: '700', color: RENKLER.yazi },
  aciklama: { marginTop: 8, fontSize: 17, lineHeight: 24, color: RENKLER.soluk },
  icerik: { flex: 1, marginTop: 24, gap: 12 },
});
