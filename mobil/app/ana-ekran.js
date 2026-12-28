import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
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

const GRAFIK_BOYU = 72; // Eşik çizgisi grafiğin tam ortasındadır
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
  const [ayrintiAcik, setAyrintiAcik] = useState(false);
  const sonHaber = useRef(0);
  const durum = sonuc.sarsinti ? 'sarsinti' : sonuc.sabit ? 'sabit' : 'hareketli';

  // Android'in geri tuşu önce Ayrıntılar'ı kapatır. Üstte alarm ekranı varken karışmaz
  useFocusEffect(
    useCallback(() => {
      if (!ayrintiAcik) return;
      const abonelik = BackHandler.addEventListener('hardwareBackPress', () => {
        setAyrintiAcik(false);
        return true;
      });
      return () => abonelik.remove();
    }, [ayrintiAcik]),
  );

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

  const algilamaYazisi =
    sonuc.oran === null ? 'Algılama hazırlanıyor, telefonu 10 saniye sabit bırak' : 'Algılama açık';
  const binaAdi = katilim ? (katilim.binaAdi ?? 'Bina') : 'Henüz bir binaya katılmadın';

  return (
    <Ekran
      durum={durum}
      canli
      buyuk={!ayrintiAcik}
      baslik={ayrintiAcik ? 'Ayrıntılar' : null}
      geri={ayrintiAcik ? () => setAyrintiAcik(false) : undefined}
      sag={<BaglantiRozeti baglanti={baglanti} />}
    >
      {ayrintiAcik ? (
        <ScrollView
          contentContainerStyle={stil.icerik}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <Text style={stil.bilgi}>
            {DURUM_YAZISI[durum]}, {algilamaYazisi.toLocaleLowerCase('tr')}
          </Text>
          {haberHatasi ? <Text style={stil.hata}>{haberHatasi}</Text> : null}
          <View style={stil.satir}>
            <Text style={stil.bilgi}>Son 6 saniye, titreşim (g)</Text>
            <Text style={stil.olcum}>{gYaz(sonuc.titresim.toFixed(3))}</Text>
          </View>
          <View style={stil.kutu}>
            <Grafik degerler={grafik} esik={esik} />
          </View>
          <Text style={stil.bilgi}>Kesikli çizgi eşik değeri</Text>

          <View style={stil.kart}>
            <View style={stil.satir}>
              <Text style={stil.kartBaslik}>Eşik değeri</Text>
              <Text style={stil.esikDeger}>{gYaz(esik)}</Text>
            </View>
            <Text style={stil.bilgi}>Önerilen: {gYaz(ONERILEN_ESIK)}</Text>
            {esik === ONERILEN_ESIK ? null : <Text style={stil.hata}>Bu telefonda farklı bir eşik kayıtlı!</Text>}
            <TextInput
              style={stil.girdi}
              value={esikGirdi}
              onChangeText={setEsikGirdi}
              keyboardType="decimal-pad"
              placeholder="Yeni değer, örnek: 0,08"
              placeholderTextColor={RENKLER.soluk}
            />
            {esikHata ? <Text style={stil.hata}>{esikHata}</Text> : null}
            <Dugme yazi="Eşiği kaydet" onPress={esikUygula} />
          </View>

          <View style={stil.satir}>
            <Text style={stil.bilgi}>{binaAdi}</Text>
            {katilim ? <Text style={stil.olcum}>Kod: {katilim.binaKodu}</Text> : null}
          </View>
        </ScrollView>
      ) : (
        <>
          <View style={stil.satir}>
            <Text style={[stil.durum, durum === 'sarsinti' && stil.sarsinti]}>{DURUM_YAZISI[durum]}</Text>
            <Text style={[stil.olcum, durum === 'sarsinti' && stil.sarsinti]}>
              {gYaz(sonuc.titresim.toFixed(3))}
            </Text>
          </View>
          <Text style={stil.bilgi}>{algilamaYazisi}</Text>
          {haberHatasi ? <Text style={stil.hata}>{haberHatasi}</Text> : null}
          <Grafik degerler={grafik} esik={esik} />
          <Pressable accessibilityRole="button" style={stil.binaKarti} onPress={() => setAyrintiAcik(true)}>
            <View style={{ flex: 1 }}>
              <Text style={stil.kartBaslik}>{binaAdi}</Text>
              <Text style={stil.bilgi}>
                {katilim ? `Kod: ${katilim.binaKodu}, eşik: ` : 'Eşik: '}
                {gYaz(esik)}
              </Text>
            </View>
            <Text style={stil.ayrintilar}>Ayrıntılar ›</Text>
          </Pressable>
        </>
      )}
    </Ekran>
  );
}

const DURUM_YAZISI = { sabit: 'Sabit', hareketli: 'Hareketli', sarsinti: 'Sarsıntı!' };

/** 0.08 -> "0,08 g" */
function gYaz(deger) {
  return `${String(deger).replace('.', ',')} g`;
}

function BaglantiRozeti({ baglanti }) {
  const renk =
    baglanti === 'Sunucuya bağlı' ? RENKLER.yesil : baglanti === 'Bağlanıyor...' ? RENKLER.turuncu : RENKLER.alarm;
  return (
    <View style={stil.rozet}>
      <View style={[stil.nokta, { backgroundColor: renk }]} />
      <Text style={stil.rozetYazi}>{baglanti}</Text>
    </View>
  );
}

/** Son 6 saniyenin titreşimi. Eşiği geçen çubuklar turuncu olur. */
function Grafik({ degerler, esik }) {
  return (
    <View style={stil.grafik}>
      {degerler.map((deger, sira) => (
        <View
          key={sira}
          style={[
            stil.cubuk,
            {
              height: Math.min(GRAFIK_BOYU, Math.max(3, (deger / esik) * (GRAFIK_BOYU / 2))),
              backgroundColor: deger >= esik ? RENKLER.turuncu : '#9DB4D6',
            },
          ]}
        />
      ))}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Line x1="0" y1="50%" x2="100%" y2="50%" stroke={RENKLER.koyuTuruncu} strokeWidth={1.5} strokeDasharray="6 4" />
      </Svg>
    </View>
  );
}

const stil = StyleSheet.create({
  icerik: { gap: 12, paddingTop: 8, paddingBottom: 40 },
  satir: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 4 },
  bilgi: { fontSize: 15, color: RENKLER.soluk },
  durum: { fontSize: 40, fontWeight: '900', color: RENKLER.yazi },
  sarsinti: { color: RENKLER.koyuTuruncu },
  olcum: { fontSize: 18, fontWeight: '800', color: RENKLER.yazi },
  rozet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  nokta: { width: 9, height: 9, borderRadius: 5 },
  rozetYazi: { fontSize: 14, fontWeight: '700', color: RENKLER.yazi },
  grafik: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: GRAFIK_BOYU,
  },
  cubuk: { width: 3, borderRadius: 2 },
  kutu: { padding: 10, borderRadius: 16, backgroundColor: RENKLER.kutu },
  kart: { gap: 10, padding: 16, borderWidth: 2, borderColor: RENKLER.ana, borderRadius: 20 },
  kartBaslik: { fontSize: 17, fontWeight: '800', color: RENKLER.yazi },
  esikDeger: { fontSize: 32, fontWeight: '900', color: RENKLER.yazi },
  binaKarti: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 18,
    backgroundColor: RENKLER.kutu,
  },
  ayrintilar: { fontSize: 16, fontWeight: '700', color: RENKLER.yazi },
  girdi: {
    borderRadius: 14,
    backgroundColor: RENKLER.kutu,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 18,
    color: RENKLER.yazi,
  },
  hata: { fontSize: 15, color: RENKLER.alarm, fontWeight: '700' },
});
