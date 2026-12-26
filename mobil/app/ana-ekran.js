import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';
import { binaKoduGetir } from '../src/bina';
import { BaglantiDurumu, telefonKimligiGetir } from '../src/canliBaglanti';
import { RENKLER } from '../src/renkler';
import { istek } from '../src/sunucu';

const ESIK_ANAHTARI = 'esikDegeri';
// Geçici başlangıç eşiği (g). K1 ve K2 değeri verince ONERILEN_ESIK buraya yazılır.
const BASLANGIC_ESIK = 0.02;
const ONERILEN_ESIK = null; // null: henüz belirlenmedi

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
  const [esik, setEsik] = useState(BASLANGIC_ESIK);
  const [esikGirdi, setEsikGirdi] = useState('');
  const [esikHata, setEsikHata] = useState('');
  const sabit = ortalama < esik;

  // Ölçüm döngüsü başlangıçta yakalanan eşiği kullanmasın diye ref tutuyoruz
  const esikRef = useRef(BASLANGIC_ESIK);
  const sarsintiAktif = useRef(false);

  useEffect(() => {
    esikRef.current = esik;
  }, [esik]);

  useEffect(() => {
    binaKoduGetir().then(setBinaKodu);
  }, []);

  // Kaydedilmiş eşiği aç, uygulama kapanınca kaybolmasın
  useEffect(() => {
    AsyncStorage.getItem(ESIK_ANAHTARI).then((kayitli) => {
      const deger = Number(kayitli);
      if (kayitli && deger > 0) setEsik(deger);
    });
  }, []);

  // Ölçüm yalnızca bu ekran öndeyken çalışır
  useFocusEffect(
    useCallback(() => {
      const tampon = [];
      Accelerometer.setUpdateInterval(20); // saniyede 50 ölçüm
      const abonelik = Accelerometer.addListener(({ x, y, z }) => {
        tampon.push(Math.abs(Math.hypot(x, y, z) - 1));
        if (tampon.length > TAMPON_BOYU) tampon.shift();
      });

      // Ekranı her ölçümde değil saniyede 10 kez yeniliyoruz
      const zamanlayici = setInterval(() => {
        if (tampon.length === 0) return;
        const enBuyuk = Math.max(...tampon.slice(-5)); // son 100 ms
        const ort = tampon.reduce((toplam, deger) => toplam + deger, 0) / tampon.length;
        setOrtalama(ort);
        setGrafik((onceki) => [...onceki.slice(1), enBuyuk]);

        // Sabitten sarsıntıya geçişte bir kez gönder, sarsıntı sürdükçe tekrarlama
        const sarsintiVar = ort >= esikRef.current;
        const telefonId = telefonKimligiGetir();
        if (sarsintiVar && !sarsintiAktif.current && telefonId !== null) {
          istek('/sarsintilar', { telefonId, telefonZamani: Date.now() }).catch(console.warn);
        }
        sarsintiAktif.current = sarsintiVar;
      }, 100);

      return () => {
        abonelik.remove();
        clearInterval(zamanlayici);
      };
    }, []),
  );

  function esikUygula() {
    // Türkçe klavyede ondalık ayırıcı virgüldür
    const deger = parseFloat(esikGirdi.trim().replace(',', '.'));
    if (isNaN(deger) || deger < 0.001 || deger > 1) {
      setEsikHata('0,001 ile 1,000 arasında bir değer girin.');
      return;
    }
    const yuvarlanmis = Number(deger.toFixed(4));
    setEsik(yuvarlanmis);
    AsyncStorage.setItem(ESIK_ANAHTARI, String(yuvarlanmis));
    setEsikGirdi('');
    setEsikHata('');
  }

  return (
    <Ekran baslik="Ana ekran" aciklama={`Bina kodu: ${binaKodu ?? 'henüz katılmadın'}`}>
      <ScrollView
        contentContainerStyle={stil.icerik}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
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
                  backgroundColor: deger >= esik ? '#E65100' : '#90A4AE',
                },
              ]}
            />
          ))}
        </View>
        <Text style={stil.bilgi}>Son 6 saniye, titreşim (g)</Text>
        <Text style={stil.bilgi}>Son 1 saniyenin ortalaması: {ortalama.toFixed(4)} g</Text>

        <View style={stil.kart}>
          <Text style={stil.kartBaslik}>Eşik değeri</Text>
          <Text style={stil.esikDeger}>{esik} g</Text>
          <Text style={stil.bilgi}>
            {ONERILEN_ESIK !== null
              ? `Önerilen (test sonucu): ${ONERILEN_ESIK} g`
              : 'Önerilen değer henüz belirlenmedi, K1 ve K2 analizi bekleniyor.'}
          </Text>

          <TextInput
            style={stil.girdi}
            value={esikGirdi}
            onChangeText={setEsikGirdi}
            keyboardType="decimal-pad"
            placeholder="Yeni değer, örnek: 0,05"
            placeholderTextColor="#8A94A6"
          />
          {esikHata ? <Text style={stil.hata}>{esikHata}</Text> : null}
          <Dugme yazi="Eşiği kaydet" onPress={esikUygula} />
        </View>
      </ScrollView>
    </Ekran>
  );
}

const stil = StyleSheet.create({
  icerik: { gap: 14, paddingBottom: 40 },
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
  kart: { gap: 10, padding: 16, borderRadius: 12, backgroundColor: RENKLER.kutu },
  kartBaslik: { fontSize: 17, fontWeight: '700', textAlign: 'center', color: RENKLER.yazi },
  esikDeger: { fontSize: 32, fontWeight: '700', textAlign: 'center', color: RENKLER.ana },
  girdi: {
    borderWidth: 2,
    borderColor: RENKLER.kutu,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 18,
    color: RENKLER.yazi,
  },
  hata: { fontSize: 14, textAlign: 'center', color: RENKLER.alarm, fontWeight: '700' },
});