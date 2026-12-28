import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { RENKLER } from '../src/renkler';
import { Sahne } from './Sahne';

/**
 * Bütün ekranların ortak çerçevesi: üstte mahalle, altta beyaz bölüm.
 * buyuk: mahalle ekranın kalanını doldurur, beyaz bölüm içindekiler kadar yer kaplar.
 * Değilse mahalle ince bir şerittir, uzun içerik kendi ScrollView'ını kullanır.
 * geri: geri düğmesinin işi. Verilmezse bir önceki ekrana döner, null ise düğme çıkmaz.
 * sag: sağ üst köşede duracak öge.
 */
export function Ekran({ baslik, aciklama, durum, canli, buyuk = false, geri, sag, children }) {
  const router = useRouter();
  const kenar = useSafeAreaInsets();
  const altBosluk = { paddingBottom: kenar.bottom + 16 };
  const icerik = (
    <>
      {baslik ? <Text style={stil.baslik}>{baslik}</Text> : null}
      {aciklama ? <Text style={stil.aciklama}>{aciklama}</Text> : null}
    </>
  );

  return (
    <KeyboardAvoidingView style={stil.ekran} behavior="padding" enabled={buyuk}>
      <View style={buyuk ? stil.buyukSahne : { height: kenar.top + 150 }}>
        <Sahne durum={durum} canli={canli} alttanKes={buyuk ? 0 : 70} />
        <View style={[stil.ust, { top: kenar.top + 8 }]}>
          {geri === null ? (
            <View />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Geri"
              hitSlop={8}
              style={stil.geri}
              onPress={geri ?? (() => router.back())}
            >
              <Svg width={22} height={22} viewBox="0 0 24 24">
                <Path
                  d="M15 5l-7 7 7 7"
                  fill="none"
                  stroke={RENKLER.yazi}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </Pressable>
          )}
          {sag}
        </View>
      </View>

      {buyuk ? (
        <ScrollView
          style={[stil.alt, stil.buyukAlt]}
          contentContainerStyle={[stil.icerik, altBosluk]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {icerik}
          <View style={stil.cocuklar}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[stil.alt, stil.icerik, { flex: 1, paddingBottom: kenar.bottom }]}>
          {icerik}
          <View style={[stil.cocuklar, { flex: 1 }]}>{children}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const stil = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENKLER.zemin },
  buyukSahne: { flex: 1, minHeight: 150 },
  ust: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  geri: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  // Beyaz bölüm yuvarlak köşeleriyle mahallenin üstüne biner
  alt: { marginTop: -24, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: RENKLER.zemin },
  buyukAlt: { flexGrow: 0, flexShrink: 1 },
  icerik: { paddingTop: 22, paddingHorizontal: 24 },
  baslik: { fontSize: 30, fontWeight: '900', color: RENKLER.yazi },
  aciklama: { marginTop: 4, marginBottom: 16, fontSize: 16, lineHeight: 22, color: RENKLER.soluk },
  cocuklar: { gap: 10 },
});
