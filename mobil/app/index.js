import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';
import { bildirimIzniIste } from '../src/bildirim';
import { RENKLER } from '../src/renkler';

export default function Giris() {
  const router = useRouter();
  const [izinDurumu, setIzinDurumu] = useState('');

  async function izinIste() {
    const verildi = await bildirimIzniIste();
    setIzinDurumu(verildi ? 'İzin verildi' : 'İzin verilmedi');
  }

  return (
    <Ekran baslik="BeatList" aciklama="Deprem sırasında binadaki herkesi uyarır.">
      <Dugme yazi="Bildirimlere izin ver" onPress={izinIste} />
      {izinDurumu ? <Text style={stil.bilgi}>{izinDurumu}</Text> : null}
      <Dugme yazi="Devam" onPress={() => router.push('/binaya-katil')} />

      <Text style={stil.gecici}>Geliştirme için geçici düğmeler</Text>
      <Dugme yazi="Ana ekran" onPress={() => router.push('/ana-ekran')} />
      <Dugme yazi="Alarm" onPress={() => router.push('/alarm')} />
      <Dugme yazi="Test modu" onPress={() => router.push('/test-modu')} />
      <Dugme yazi="Yönetici" onPress={() => router.push('/yonetici')} />
    </Ekran>
  );
}

const stil = StyleSheet.create({
  bilgi: { fontSize: 16, textAlign: 'center', color: RENKLER.soluk },
  gecici: { marginTop: 24, fontSize: 14, color: RENKLER.soluk },
});
