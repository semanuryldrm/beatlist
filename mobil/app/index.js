import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';
import { bildirimIzniIste } from '../src/bildirim';
import { binaKoduGetir } from '../src/bina';
import { tamEkranIzniIste } from '../src/depremAlarmi';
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
    if (!verildi) return setIzinDurumu('İzin verilmedi');
    // Kilitli ekranda alarmın açılması için Android 14 ayrıca bu izni ister
    setIzinDurumu(tamEkranIzniIste() ? 'İzin verildi' : 'Açılan ayarda BeatList için tam ekran bildirimine de izin ver');
  }

  return (
    <Ekran baslik="BeatList" aciklama="Deprem sırasında binadaki herkesi uyarır." buyuk geri={null}>
      {binaKodu ? (
        <Dugme yazi="Ana ekran" onPress={() => router.push('/ana-ekran')} />
      ) : (
        <Dugme yazi="Devam" onPress={() => router.push('/binaya-katil')} />
      )}
      <View style={stil.dugmeler}>
        {binaKodu ? <Dugme kucuk yazi="Başka binaya katıl" onPress={() => router.push('/binaya-katil')} /> : null}
        <Dugme kucuk yazi="Bildirimlere izin ver" onPress={izinIste} />
        <Dugme kucuk yazi="Test modu" onPress={() => router.push('/test-modu')} />
        <Dugme kucuk yazi="Yönetici" onPress={() => router.push('/yonetici')} />
      </View>
      {izinDurumu ? <Text style={{ fontSize: 16, textAlign: 'center', color: RENKLER.soluk }}>{izinDurumu}</Text> : null}
    </Ekran>
  );
}

const stil = StyleSheet.create({
  dugmeler: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
