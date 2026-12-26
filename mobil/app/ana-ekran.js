import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';
import { AYARLAR } from '../../algilama/src/index.js';
import { algilamayiBaslat } from '../src/algilama';
import { katilimGetir } from '../src/bina';
import { BaglantiDurumu, telefonKimligiGetir } from '../src/canliBaglanti';
import { yenidenKatil } from '../src/katilim';
import { RENKLER } from '../src/renkler';
import { istek } from '../src/sunucu';

// Eski hesabın kayıtlı eşiği ('esikDegeri') yeni hesaba uymaz, o yüzden anahtar değişti
const ESIK_ANAHTARI = 'titresimEsigi';
// K1 ve K2'nin seçtiği değer (g), algilama/src/ayarlar.js dosyasından gelir
const ONERILEN_ESIK = AYARLAR.titresimEsigi;
// Bunun altındaki titreşimde telefon zaten sabit sayılıyor
const EN_KUCUK_ESIK = AYARLAR.sabitlikEsigi;

const HABER_ARALIGI_MS = 3000; // aynı sarsıntıda sunucuya en sık 3 saniyede bir haber

const GRAFIK_OLCEK = 1500; // 0.1 g = 150 piksel
const GRAFIK_BOYU = 150;
const CUBUK_SAYISI = 60; // 100 ms'de bir çubuk, yani son 6 saniye
const ILK_SONUC = { sabit: false, titresim: 0, oran: null, sarsinti: false };

/** Sunucuya sarsıntı haberi yollar. Sunucu telefonu tanımıyorsa yeniden katılıp bir kez daha dener. */
async function haberVer() {
  const telefonId = telefonKimligiGetir();
  if (telefonId === null) throw new Error('önce bir binaya katıl');
  const telefonZamani = Date.now();
  try {
    await istek('/sarsintilar', { telefonId, telefonZamani });
  } catch (hata) {
    if (hata.message !== 'Telefon bulunamadı') throw hata;
    const yeni = await yenidenKatil();
    await istek('/sarsintilar', { telefonId: yeni.telefonId, telefonZamani });
  }
}

export default function AnaEkran() {
  useKeepAwake();
  const baglanti = useContext(BaglantiDurumu);
  const [katilim, setKatilim] = useState(null);
  const [grafik, setGrafik] = useState(() => Array(CUBUK_SAYISI).fill(0));
  const [sonuc, setSonuc] = useState(ILK_SONUC);
  const [haberHatasi, setHaberHatasi] = useState('');
  const [esik, setEsik] = useState(ONERILEN_ESIK);
  const [esikGirdi, setEsikGirdi] = useState('');
  const [esikHata, setEsikHata] = useState('');
  const sonHaber = useRef(0);

  // Sunucuya bağlantı değişince de okunur, çünkü telefon kendiliğinden yeniden katılmış olabilir
  useEffect(() => {
    katilimGetir().then(setKatilim);
  }, [baglanti]);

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
      let son = ILK_SONUC;
      let enBuyuk = 0;
      const durdur = algilamayiBaslat((yeni) => {
        son = yeni;
        enBuyuk = Math.max(enBuyuk, yeni.titresim);
        if (yeni.sarsinti && Date.now() - sonHaber.current >= HABER_ARALIGI_MS) {
          sonHaber.current = Date.now();
          haberVer().then(
            () => setHaberHatasi(''),
            (hata) => setHaberHatasi(`Haber gönderilemedi: ${hata.message}`),
          );
        }
      }, esik);

      // Ekranı her ölçümde değil saniyede 10 kez yeniliyoruz
      const zamanlayici = setInterval(() => {
        const tepe = enBuyuk; // son 100 ms'nin en büyüğü
        enBuyuk = 0;
        setSonuc(son);
        setGrafik((onceki) => [...onceki.slice(1), tepe]);
      }, 100);

      return () => {
        durdur();
        clearInterval(zamanlayici);
      };
    }, [esik]),
  );

  function esikUygula() {
    // Türkçe klavyede ondalık ayırıcı virgüldür
    const deger = parseFloat(esikGirdi.trim().replace(',', '.'));
    if (isNaN(deger) || deger < EN_KUCUK_ESIK || deger > 1) {
      setEsikHata(`${EN_KUCUK_ESIK} ile 1 arasında bir değer girin.`);
      return;
    }
    const yuvarlanmis = Number(deger.toFixed(4));
    setEsik(yuvarlanmis);
    // Önerilen değer saklanmaz, ayarlar.js değişince telefon da yeni değeri kullanır
    if (yuvarlanmis === ONERILEN_ESIK) AsyncStorage.removeItem(ESIK_ANAHTARI);
    else AsyncStorage.setItem(ESIK_ANAHTARI, String(yuvarlanmis));
    setEsikGirdi('');
    setEsikHata('');
  }

  return (
    <Ekran baslik="Ana ekran" aciklama={katilim ? `${katilim.binaAdi ?? 'Bina'} (${katilim.binaKodu})` : 'Henüz bir binaya katılmadın'}>
      <ScrollView
        contentContainerStyle={stil.icerik}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Text style={stil.bilgi}>{baglanti}</Text>
        <Text style={stil.bilgi}>
          {sonuc.oran === null ? 'Algılama hazırlanıyor, telefonu 10 saniye sabit bırak' : 'Algılama açık'}
        </Text>
        {haberHatasi ? <Text style={stil.hata}>{haberHatasi}</Text> : null}

        <View style={[stil.rozet, { backgroundColor: sonuc.sabit ? '#2E7D32' : '#E65100' }]}>
          <Text style={stil.rozetYazi}>{sonuc.sarsinti ? 'Sarsıntı!' : sonuc.sabit ? 'Sabit' : 'Hareketli'}</Text>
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
        <Text style={stil.bilgi}>Şu anki titreşim: {sonuc.titresim.toFixed(3)} g</Text>

        <View style={stil.kart}>
          <Text style={stil.kartBaslik}>Eşik değeri</Text>
          <Text style={stil.esikDeger}>{esik} g</Text>
          <Text style={stil.bilgi}>
            Önerilen: {ONERILEN_ESIK} g
            {esik === ONERILEN_ESIK ? '' : '\nBu telefonda farklı bir eşik kayıtlı!'}
          </Text>

          <TextInput
            style={stil.girdi}
            value={esikGirdi}
            onChangeText={setEsikGirdi}
            keyboardType="decimal-pad"
            placeholder="Yeni değer, örnek: 0,08"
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
