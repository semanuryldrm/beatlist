import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useReducer, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { DonenSahne } from '../bilesenler/DonenSahne';
import { DuaBaloncugu } from '../bilesenler/DuaBaloncugu';
import { DUALAR, YERLER } from '../src/alarmYerleri';
import { alarmKapandi } from '../src/depremAlarmi';
import { RENKLER } from '../src/renkler';
import { yereGec } from '../src/sahneSaati';
import { sessizAyariniKoru } from '../src/sesAyari';

export default function Alarm() {
  useKeepAwake(); // Kilitli telefonda ekran birkaç saniye sonra yeniden kararmasın
  const router = useRouter();
  const player = useAudioPlayer(require('../assets/alarm.wav'));
  const kenar = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [{ sira, tur }, setSira] = useReducer(
    (onceki, yeni) => yereGec(onceki, yeni, YERLER.length),
    { sira: 0, tur: 0 },
  );
  const { yer, yap, kacin } = YERLER[sira];
  const dua = DUALAR[(sira + tur) % DUALAR.length];
  // Yazılar ekran genişliğine göre büyür, dar telefonda da tek satıra sığar
  const boy = (oran) => ({ fontSize: Math.min(width, 480) * oran });
  const kayma = useRef(new Animated.Value(0)).current;

  useEffect(() => alarmKapandi, []);

  // Uygulama doğrudan bu ekranla açıldıysa geri dönülecek ekran yoktur
  const kapat = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // Yeni yerin yazısı sağdan kayarak gelir
  useEffect(() => {
    kayma.setValue(24);
    Animated.timing(kayma, { toValue: 0, duration: 220, useNativeDriver: true }).start();
  }, [sira, kayma]);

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
      <StatusBar style="light" />
      <DonenSahne sira={sira} onSiraDegisti={setSira} onOynatmaDegisti={sessizAyariniKoru} />
      <Karartma />
      <DuaBaloncugu sira={sira} dua={dua} yaziBoyu={Math.min(width, 480) * 0.046} />

      <View style={[stil.ust, { paddingTop: kenar.top + 8 }]}>
        <Text style={stil.uyari} maxFontSizeMultiplier={1}>DEPREM UYARISI</Text>
        <Animated.View style={[stil.yer, { transform: [{ translateX: kayma }] }]}>
          <Text style={[stil.yerAdi, boy(yer.length > 13 ? 0.088 : 0.104)]} {...TEK_SATIR}>
            {yer}
          </Text>
          <View style={stil.yap}>
            <Text style={[stil.yapYazi, boy(0.062)]} {...TEK_SATIR}>
              ✓ {yap}
            </Text>
          </View>
          <Text style={[stil.kacin, boy(0.048)]} {...TEK_SATIR}>
            <Text style={stil.carpi}>✕</Text> {kacin}
          </Text>
        </Animated.View>
      </View>

      <View style={[stil.alt, { paddingBottom: kenar.bottom + 16 }]}>
        <View style={stil.komutlar}>
          {['ÇÖK', 'KAPAN', 'TUTUN'].map((komut) => (
            <Text key={komut} style={[stil.komut, boy(0.088)]} maxFontSizeMultiplier={1}>
              {komut}
            </Text>
          ))}
        </View>
        <Pressable accessibilityRole="button" style={stil.kapat} onPress={kapat}>
          <Text style={stil.kapatYazi}>Kapat</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Yazılar her sahnenin üstünde okunsun diye ekranın üstünü ve altını koyulaştırır */
function Karartma() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id="ust" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={KOYU} stopOpacity="0.88" />
          <Stop offset="1" stopColor={KOYU} stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="alt" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={KOYU} stopOpacity="0" />
          <Stop offset="0.7" stopColor={KOYU} stopOpacity="0.92" />
          <Stop offset="1" stopColor={KOYU} stopOpacity="0.92" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="36%" fill="url(#ust)" />
      <Rect y="66%" width="100%" height="34%" fill="url(#alt)" />
    </Svg>
  );
}

const KOYU = '#0A0C16';
const TEK_SATIR = { numberOfLines: 1, adjustsFontSizeToFit: true, maxFontSizeMultiplier: 1 };

const stil = StyleSheet.create({
  ekran: { flex: 1, justifyContent: 'space-between', backgroundColor: KOYU, overflow: 'hidden' },
  ust: { alignItems: 'center', paddingHorizontal: 20, gap: 10 },
  uyari: {
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: RENKLER.alarm,
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  yer: { alignSelf: 'stretch', alignItems: 'center', gap: 8 },
  yerAdi: { fontWeight: '900', textAlign: 'center', color: '#FFFFFF' },
  yap: {
    maxWidth: '100%',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 24,
    backgroundColor: '#0B7A3B',
  },
  yapYazi: { fontWeight: '800', color: '#FFFFFF' },
  kacin: { fontWeight: '700', color: '#FFFFFF', textShadowColor: KOYU, textShadowRadius: 6 },
  carpi: { color: '#FF5A5F' },
  alt: { paddingHorizontal: 20, gap: 16 },
  komutlar: { flexDirection: 'row', justifyContent: 'space-between' },
  komut: { fontWeight: '900', color: '#FFFFFF' },
  kapat: { padding: 16, borderRadius: 16, alignItems: 'center', backgroundColor: '#FFFFFF' },
  kapatYazi: { fontSize: 18, fontWeight: '700', color: '#10131F' },
});
