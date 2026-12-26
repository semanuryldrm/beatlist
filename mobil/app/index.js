import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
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
      {izinDurumu ? <Text style={{ fontSize: 16, textAlign: 'center', color: RENKLER.soluk }}>{izinDurumu}</Text> : null}
      <Dugme yazi="Devam" onPress={() => router.push('/binaya-katil')} />
    </Ekran>
  );
}