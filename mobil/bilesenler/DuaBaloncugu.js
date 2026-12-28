import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { YERLER } from '../src/alarmYerleri';

// Sahne videosu ve resimleri 720x1558. Ekranı doldururken kenarlarından kırpılabilir
const GORUNTU_ORANI = 720 / 1558;
// Baloncuk yeşil işaretin üstünde biter, onu ve kırmızı işareti kapatmaz
const BALON_ALTI = 0.452;
const KENAR = 12;

/** Sahnedeki kişinin düşünce baloncuğu. Her yerde yeniden açılır, kamera dönerken kapanır. */
export function DuaBaloncugu({ sira, dua, yaziBoyu }) {
  const [ekran, setEkran] = useState(null);
  const gorunme = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    gorunme.setValue(0);
    const gecis = (deger, sure) => Animated.timing(gorunme, { toValue: deger, duration: sure, useNativeDriver: true });
    const animasyon = Animated.sequence([
      Animated.delay(150),
      gecis(1, 180),
      Animated.delay(1350),
      gecis(0, 120),
    ]);
    animasyon.start();
    return () => animasyon.stop();
  }, [sira, gorunme]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={({ nativeEvent }) => setEkran(nativeEvent.layout)}
    >
      {ekran ? <Baloncuk ekran={ekran} bas={YERLER[sira].bas} dua={dua} yaziBoyu={yaziBoyu} gorunme={gorunme} /> : null}
    </View>
  );
}

function Baloncuk({ ekran, bas, dua, yaziBoyu, gorunme }) {
  // Resimdeki yerin ekrandaki karşılığı ("cover" ile aynı hesap)
  const boy = Math.max(ekran.height, ekran.width / GORUNTU_ORANI);
  const en = boy * GORUNTU_ORANI;
  const x = (oran) => ekran.width / 2 + (oran - 0.5) * en;
  const y = (oran) => ekran.height / 2 + (oran - 0.5) * boy;

  const basX = x(bas.x);
  const balonAlti = y(BALON_ALTI);
  const aralik = y(bas.y) - balonAlti;
  const buyume = gorunme.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: gorunme, transform: [{ scale: buyume }] }]}>
      <View
        style={[
          stil.balon,
          {
            bottom: ekran.height - balonAlti,
            maxWidth: ekran.width * 0.72 - KENAR,
            // Kısa duada da baloncuk başın üstüne uzanır
            minWidth: basX + 28 - KENAR,
          },
        ]}
      >
        <Text style={[stil.yazi, { fontSize: yaziBoyu }]} maxFontSizeMultiplier={1}>
          {dua}
        </Text>
      </View>
      {/* Baştan baloncuğa çıkan noktalar */}
      {[
        { yer: 0.14, cap: 15 },
        { yer: 0.48, cap: 11 },
        { yer: 0.78, cap: 7 },
      ].map(({ yer, cap }) => (
        <View
          key={cap}
          style={[
            stil.nokta,
            { width: cap, height: cap, left: basX - cap / 2, top: balonAlti + aralik * yer - cap / 2 },
          ]}
        />
      ))}
    </Animated.View>
  );
}

const stil = StyleSheet.create({
  balon: {
    position: 'absolute',
    left: KENAR,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
  },
  yazi: { fontWeight: '700', textAlign: 'center', color: '#10131F' },
  nokta: { position: 'absolute', borderRadius: 8, backgroundColor: '#FFFFFF' },
});
