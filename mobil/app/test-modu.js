import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';
import { kaydiYaz } from '../src/kayit';
import { RENKLER } from '../src/renkler';

const HAREKETLER = ['sabit', 'sallama', 'vurma', 'dusurme', 'yurume'];
const KISILER = ['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8'];

export default function TestModu() {
  useKeepAwake();
  const router = useRouter();
  const [hareket, setHareket] = useState(HAREKETLER[0]);
  const [kisi, setKisi] = useState(KISILER[0]);
  const [kayitta, setKayitta] = useState(false);
  const [sayac, setSayac] = useState({ sure: 0, adet: 0 });
  const [kayitlar, setKayitlar] = useState([]);
  const [hata, setHata] = useState('');
  const olcumler = useRef([]);

  // Kayıt sürerken ölçümleri biriktirir. Ekrandan çıkılırsa dinleme de durur.
  useEffect(() => {
    if (!kayitta) return;

    olcumler.current = [];
    const baslangic = Date.now();
    Accelerometer.setUpdateInterval(20); // saniyede 50 ölçüm
    const abonelik = Accelerometer.addListener(({ x, y, z }) => {
      olcumler.current.push({ zaman: Date.now(), x, y, z });
    });
    // Ekranı her ölçümde değil saniyede 4 kez yeniliyoruz, telefon yavaşlamasın
    const zamanlayici = setInterval(() => {
      setSayac({ sure: (Date.now() - baslangic) / 1000, adet: olcumler.current.length });
    }, 250);

    return () => {
      abonelik.remove();
      clearInterval(zamanlayici);
    };
  }, [kayitta]);

  function baslat() {
    setHata('');
    setSayac({ sure: 0, adet: 0 });
    setKayitta(true);
  }

  async function durdur() {
    setKayitta(false);
    if (olcumler.current.length === 0) {
      setHata('Hiç ölçüm gelmedi, kayıt oluşturulmadı.');
      return;
    }
    try {
      const kayit = await kaydiYaz(hareket, kisi, olcumler.current);
      setKayitlar((onceki) => [kayit, ...onceki]);
    } catch (sorun) {
      setHata(`Kayıt yazılamadı: ${sorun.message}`);
    }
  }

  async function paylas(kayit) {
    try {
      await Sharing.shareAsync(kayit.adres, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' });
    } catch (sorun) {
      setHata(`Paylaşılamadı: ${sorun.message}`);
    }
  }

  return (
    <Ekran baslik="Test modu" aciklama="Eşikleri seçmek için hareket kaydı alır." geri={() => router.dismissTo('/')}>
      <ScrollView contentContainerStyle={stil.icerik}>
        <Secim baslik="Hareket" secenekler={HAREKETLER} secili={hareket} sec={setHareket} kapali={kayitta} />
        <Secim baslik="Kaydı alan" secenekler={KISILER} secili={kisi} sec={setKisi} kapali={kayitta} />

        <Text style={stil.sayac}>
          {sayac.sure.toFixed(1)} sn, {sayac.adet} ölçüm
        </Text>
        <Dugme yazi={kayitta ? 'Durdur' : 'Başlat'} onPress={kayitta ? durdur : baslat} />
        {hata ? <Text style={stil.hata}>{hata}</Text> : null}

        {kayitlar.map((kayit) => (
          <View key={kayit.ad} style={stil.kayit}>
            <Text style={stil.kayitYazi}>
              {kayit.ad} ({kayit.adet} ölçüm)
            </Text>
            <Dugme ikincil yazi="Paylaş" onPress={() => paylas(kayit)} />
          </View>
        ))}
      </ScrollView>
    </Ekran>
  );
}

function Secim({ baslik, secenekler, secili, sec, kapali }) {
  return (
    <View>
      <Text style={stil.secimBaslik}>{baslik}</Text>
      <View style={stil.secimler}>
        {secenekler.map((secenek) => (
          <Pressable
            key={secenek}
            style={[stil.secim, secenek === secili && stil.seciliSecim]}
            onPress={() => sec(secenek)}
            disabled={kapali}
          >
            <Text style={[stil.secimYazi, secenek === secili && stil.seciliYazi]}>{secenek}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const stil = StyleSheet.create({
  icerik: { gap: 16, paddingBottom: 24 },
  secimBaslik: { marginBottom: 8, fontSize: 16, fontWeight: '700', color: RENKLER.yazi },
  secimler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  secim: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: RENKLER.kutu },
  seciliSecim: { backgroundColor: RENKLER.ana },
  secimYazi: { fontSize: 15, color: RENKLER.yazi },
  seciliYazi: { fontWeight: '700', color: '#FFFFFF' },
  sayac: { fontSize: 26, fontWeight: '800', textAlign: 'center', color: RENKLER.yazi },
  hata: { fontSize: 15, color: RENKLER.alarm },
  kayit: { gap: 8, padding: 12, borderRadius: 12, backgroundColor: RENKLER.kutu },
  kayitYazi: { fontSize: 15, color: RENKLER.yazi },
});
