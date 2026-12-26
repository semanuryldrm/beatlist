import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { yerelBildirimGoster } from '../src/bildirim';
import { BaglantiDurumu, canliBaglan, canliMesajGonder } from '../src/canliBaglanti';
import { RENKLER } from '../src/renkler';

export default function Duzen() {
  const router = useRouter();
  const [baglanti, setBaglanti] = useState('Bağlanıyor...');
  const sonAlarm = useRef(null);

  // Bağlantı burada durur, böylece hangi ekran açık olursa olsun alarm gelir
  useEffect(() => {
    return canliBaglan((mesaj) => {
      if (mesaj.tip !== 'alarm' || mesaj.alarmId === sonAlarm.current) return;
      sonAlarm.current = mesaj.alarmId;
      router.navigate('/alarm');
      canliMesajGonder({ tip: 'alarm-basladi', alarmId: mesaj.alarmId });
      yerelBildirimGoster('DEPREM UYARISI', 'Çök, kapan, tutun').catch(console.warn);
    }, setBaglanti);
  }, [router]);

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
