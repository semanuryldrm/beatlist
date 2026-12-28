import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';
import { bildirimIzniIste } from '../src/bildirim';
import { binaKoduGetir, katilimGetir } from '../src/bina';
import { DINLEME_VAR, dinlemeAcikMi, dinlemeyiBaslat, dinlemeyiDurdur, pilIzniIste } from '../src/kapaliykenDinleme';
import { katilimIstegi } from '../src/katilim';
import { RENKLER } from '../src/renkler';

export default function Giris() {
  const router = useRouter();
  const [izinDurumu, setIzinDurumu] = useState('');
  const [binaKodu, setBinaKodu] = useState(null);
  const [dinliyor, setDinliyor] = useState(dinlemeAcikMi);

  useFocusEffect(
    useCallback(() => {
      binaKoduGetir().then(setBinaKodu);
    }, []),
  );

  async function izinIste() {
    const verildi = await bildirimIzniIste();
    setIzinDurumu(verildi ? 'İzin verildi' : 'İzin verilmedi');
  }

  /** Uygulama kapalıyken sarsıntı ölçmeyi açar ya da kapatır (yalnızca Android) */
  async function dinlemeyiDegistir() {
    try {
      if (dinliyor) {
        dinlemeyiDurdur();
        setIzinDurumu('Kapalıyken dinleme durdu');
      } else {
        await bildirimIzniIste();
        const { binaKodu: kod, rol } = await katilimGetir();
        dinlemeyiBaslat(await katilimIstegi(kod, rol));
        setIzinDurumu('Kapalıyken de dinliyor. Telefonu masaya bırakıp ekranı kilitleyebilirsin.');
        pilIzniIste();
      }
    } catch (hata) {
      setIzinDurumu(`Olmadı: ${hata.message}`);
    }
    setDinliyor(dinlemeAcikMi());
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
        {DINLEME_VAR && binaKodu ? (
          <Dugme
            kucuk
            yazi={dinliyor ? 'Kapalıyken dinlemeyi durdur' : 'Kapalıyken de dinle'}
            onPress={dinlemeyiDegistir}
          />
        ) : null}
      </View>
      {izinDurumu ? <Text style={{ fontSize: 16, textAlign: 'center', color: RENKLER.soluk }}>{izinDurumu}</Text> : null}
    </Ekran>
  );
}

const stil = StyleSheet.create({
  dugmeler: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
