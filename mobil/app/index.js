import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';
import { bildirimIzniIste } from '../src/bildirim';
import { binaKoduGetir } from '../src/bina';
import { RENKLER } from '../src/renkler';

export default function Giris() {
  const router = useRouter();
  const [izinDurumu, setIzinDurumu] = useState('');
  const [binaKodu, setBinaKodu] = useState(null);

  useFocusEffect(
    useCallback(() => {
      binaKoduGetir().then(setBinaKodu);
    }, []),
  );

  async function izinIste() {
    const verildi = await bildirimIzniIste();
    setIzinDurumu(verildi ? 'İzin verildi' : 'İzin verilmedi');
  }

  return (
    <Ekran baslik="BeatList" aciklama="Deprem sırasında binadaki herkesi uyarır." buyuk geri={null}>
      {binaKodu ? (
        <>
          <Dugme yazi="Ana ekran" onPress={() => router.push('/ana-ekran')} />
          <Dugme ikincil yazi="Başka binaya katıl" onPress={() => router.push('/binaya-katil')} />
        </>
      ) : (
        <Dugme yazi="Devam" onPress={() => router.push('/binaya-katil')} />
      )}
      <Dugme ikincil yazi="Bildirimlere izin ver" onPress={izinIste} />
      {izinDurumu ? <Text style={{ fontSize: 16, textAlign: 'center', color: RENKLER.soluk }}>{izinDurumu}</Text> : null}
      <Dugme ikincil yazi="Test modu" onPress={() => router.push('/test-modu')} />
    </Ekran>
  );
}
