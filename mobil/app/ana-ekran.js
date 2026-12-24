import { useKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { useCallback, useContext, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ekran } from '../bilesenler/Ekran';
import { binaKoduGetir } from '../src/bina';
import { BaglantiDurumu } from '../src/canliBaglanti';
import { RENKLER } from '../src/renkler';

// Geçici eşik (g). Bu değerin altı "sabit" sayılır, gerçeğini K1 ve K2 kayıtlarla seçecek.
const ESIK = 0.02;
const GRAFIK_OLCEK = 1500; // 0.1 g = 150 piksel
const GRAFIK_BOYU = 150;
const CUBUK_SAYISI = 60; // 100 ms'de bir çubuk, yani son 6 saniye
const TAMPON_BOYU = 50; // 50 Hz'de yaklaşık 1 saniye

export default function AnaEkran() {
  useKeepAwake();
  const baglanti = useContext(BaglantiDurumu);
  const [binaKodu, setBinaKodu] = useState(null);
  const [grafik, setGrafik] = useState(() => Array(CUBUK_SAYISI).fill(0));
  const [ortalama, setOrtalama] = useState(0);
  const sabit = ortalama < ESIK;

  useEffect(() => {
    binaKoduGetir().then(setBinaKodu);
  }, []);

  // Ölçüm yalnızca bu ekran öndeyken çalışır
  useFocusEffect(
    useCallback(() => {
      const tampon = [];
      Accelerometer.setUpdateInterval(20); // saniyede 50 ölçüm
      const abonelik = Accelerometer.addListener(({ x, y, z }) => {
        // YAPILACAK (M11): A1 birleşince algilama/ klasöründeki titresimHesapla kullanılacak
        tampon.push(Math.abs(Math.hypot(x, y, z) - 1));
        if (tampon.length > TAMPON_BOYU) tampon.shift();
      });

      // Ekranı her ölçümde değil saniyede 10 kez yeniliyoruz, telefon ısınmasın
      const zamanlayici = setInterval(() => {
        if (tampon.length === 0) return;
        const enBuyuk = Math.max(...tampon.slice(-5)); // son 100 ms
        setOrtalama(tampon.reduce((toplam, deger) => toplam + deger, 0) / tampon.length);
        setGrafik((onceki) => [...onceki.slice(1), enBuyuk]);
      }, 100);

      return () => {
        abonelik.remove();
        clearInterval(zamanlayici);
      };
    }, []),
  );

  return (
    <Ekran baslik="Ana ekran" aciklama={`Bina kodu: ${binaKodu ?? 'henüz katılmadın'}`}>
      <Text style={stil.bilgi}>{baglanti}</Text>
      <View style={[stil.rozet, { backgroundColor: sabit ? '#2E7D32' : '#E65100' }]}>
        <Text style={stil.rozetYazi}>{sabit ? 'Sabit' : 'Hareketli'}</Text>
      </View>

      <View style={stil.grafik}>
        {grafik.map((deger, sira) => (
          <View
            key={sira}
            style={[
              stil.cubuk,
              {
                height: Math.min(GRAFIK_BOYU, Math.max(2, deger * GRAFIK_OLCEK)),
                backgroundColor: deger >= ESIK ? '#E65100' : '#90A4AE',
              },
            ]}
          />
        ))}
      </View>
      <Text style={stil.bilgi}>Son 6 saniye, titreşim (g)</Text>
      <Text style={stil.bilgi}>Son 1 saniyenin ortalaması: {ortalama.toFixed(4)} g</Text>
    </Ekran>
  );
}

const stil = StyleSheet.create({
  bilgi: { fontSize: 15, textAlign: 'center', color: RENKLER.soluk },
  rozet: { alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 32, borderRadius: 20 },
  rozetYazi: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  grafik: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: GRAFIK_BOYU + 12,
    padding: 6,
    borderRadius: 12,
    backgroundColor: RENKLER.kutu,
  },
  cubuk: { width: 3, borderRadius: 1 },
});
