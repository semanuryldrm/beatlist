import { useLastNotificationResponse } from 'expo-notifications';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { yerelBildirimGoster } from '../src/bildirim';
import { BaglantiDurumu, canliBaglan, canliMesajGonder } from '../src/canliBaglanti';
import { kayitliTelefonuTanit, yenidenKatil } from '../src/katilim';
import { RENKLER } from '../src/renkler';

export default function Duzen() {
  const router = useRouter();
  const yol = useRef('/');
  yol.current = usePathname();
  const dokunulanBildirim = useLastNotificationResponse();
  const [baglanti, setBaglanti] = useState('Bağlanıyor...');
  const sonAlarm = useRef(null);

  /** Alarm ekranını açar. Bu alarm daha önce geldiyse bir şey yapmaz, false döner. */
  function alarmiAc(alarmId) {
    if (alarmId === sonAlarm.current) return false;
    sonAlarm.current = alarmId;
    // Önceki alarm ekranı kapatılmadıysa üstüne ikincisi açılmaz
    if (yol.current !== '/alarm') router.navigate('/alarm');
    return true;
  }

  // Bağlantı burada durur, böylece hangi ekran açık olursa olsun alarm gelir
  useEffect(() => {
    function katilmaEkraniniAc(hata) {
      console.warn(hata);
      if (yol.current !== '/binaya-katil') router.navigate('/binaya-katil');
    }

    const kapat = canliBaglan((mesaj) => {
      // Sunucu yeniden başladıysa telefonu tanımaz, saklanan bina koduyla yeniden katılırız
      if (mesaj.tip === 'hata') {
        sonAlarm.current = null; // Alarm numaraları da baştan başlar, yenisi eskisi sanılmasın
        yenidenKatil().catch(katilmaEkraniniAc);
      }
      if (mesaj.tip !== 'alarm' || !alarmiAc(mesaj.alarmId)) return;
      canliMesajGonder({ tip: 'alarm-basladi', alarmId: mesaj.alarmId });
      yerelBildirimGoster('DEPREM UYARISI', 'Çök, kapan, tutun').catch(console.warn);
    }, setBaglanti);
    kayitliTelefonuTanit().catch(katilmaEkraniniAc);
    return kapat;
  }, [router]);

  // Uygulama kapalıyken gelen bildirime dokununca da alarm ekranı açılır
  useEffect(() => {
    const alarmId = Number(dokunulanBildirim?.notification.request.content.data?.alarmId);
    if (alarmId) alarmiAc(alarmId);
  }, [dokunulanBildirim]);

  return (
    <BaglantiDurumu.Provider value={baglanti}>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="index" options={{ title: 'BeatList' }} />
        <Stack.Screen name="binaya-katil" options={{ title: 'Binaya katıl' }} />
        <Stack.Screen name="ana-ekran" options={{ title: 'Ana ekran' }} />
        <Stack.Screen name="alarm" options={{ headerShown: false }} />
        <Stack.Screen
  name="test-modu"
  options={{
    title: 'Test modu',
    headerBackVisible: false,
    headerLeft: () => (
      <Pressable
        onPress={() => router.dismissTo('/')}
        style={{
          backgroundColor: RENKLER.ana,
          paddingVertical: 8,
          paddingHorizontal: 14,
          borderRadius: 10,
          marginRight: 8,
        }}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700' }}>← Ana menü</Text>
      </Pressable>
    ),
  }}
/>
        <Stack.Screen name="yonetici" options={{ title: 'Yönetici' }} />
      </Stack>
    </BaglantiDurumu.Provider>
  );
}
