import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AYARLAR } from '../../algilama/src/index.js';
import { algilamayiBaslat } from '../src/algilama';
import { katilimGetir } from '../src/bina';
import { BaglantiDurumu, telefonKimligiGetir } from '../src/canliBaglanti';
import { yenidenKatil } from '../src/katilim';
import { istek } from '../src/sunucu';

const C = {
  zemin: '#0B0F17',
  kart: '#151C28',
  kenar: '#243044',
  yazi: '#F4F6FA',
  soluk: '#9AA6BA',
  sabit: '#16A34A',
  hareket: '#F59E0B',
  sarsinti: '#EF4444',
  bilgi: '#38BDF8',
  vurgu: '#E53935',
};

const ESIK_ANAHTARI = 'titresimEsigi';
const ONERILEN_ESIK = AYARLAR.titresimEsigi;
// sabitlikEsigi henüz tanımlı değil, o zaman alt sınır 0,01 olur
const EN_KUCUK_ESIK = AYARLAR.sabitlikEsigi ?? 0.01;
const HABER_ARALIGI_MS = 3000;
const GRAFIK_OLCEK = 1500;
const GRAFIK_BOYU = 120;
const CUBUK_SAYISI = 60;
const ILK_SONUC = { sabit: false, titresim: 0, oran: null, sarsinti: false };

/** Sunucuya sarsıntı haberi yollar. Telefon tanınmazsa yeniden katılıp bir kez daha dener. */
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
  const nabiz = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    katilimGetir().then(setKatilim);
  }, [baglanti]);

  useEffect(() => {
    AsyncStorage.getItem(ESIK_ANAHTARI).then((kayitli) => {
      const deger = Number(kayitli);
      if (kayitli && deger > 0) setEsik(deger);
    });
  }, []);

  // Sarsıntı anında kartın kısa süre büyüyüp küçülmesi
  useEffect(() => {
    if (!sonuc.sarsinti) return;
    Animated.sequence([
      Animated.timing(nabiz, { toValue: 1.05, duration: 140, useNativeDriver: true }),
      Animated.timing(nabiz, { toValue: 1, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [sonuc.sarsinti, nabiz]);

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

      const zamanlayici = setInterval(() => {
        const tepe = enBuyuk;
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
    const deger = parseFloat(esikGirdi.trim().replace(',', '.'));
    if (isNaN(deger) || deger < EN_KUCUK_ESIK || deger > 1) {
      setEsikHata(`${EN_KUCUK_ESIK} ile 1 arasında bir değer girin.`);
      return;
    }
    const yuvarlanmis = Number(deger.toFixed(4));
    setEsik(yuvarlanmis);
    if (yuvarlanmis === ONERILEN_ESIK) AsyncStorage.removeItem(ESIK_ANAHTARI);
    else AsyncStorage.setItem(ESIK_ANAHTARI, String(yuvarlanmis));
    setEsikGirdi('');
    setEsikHata('');
  }

  const durum = sonuc.sarsinti
    ? { etiket: 'SARSINTI', renk: C.sarsinti }
    : sonuc.sabit
      ? { etiket: 'SABİT', renk: C.sabit }
      : { etiket: 'HAREKETLİ', renk: C.hareket };

  const baglantiRenk = baglanti.startsWith('Sunucuya bağlı')
    ? C.sabit
    : baglanti.startsWith('Bağlantı koptu')
      ? C.sarsinti
      : C.hareket;

  return (
    <ScrollView style={stil.zemin} contentContainerStyle={stil.icerik} keyboardShouldPersistTaps="handled">
      <View style={stil.ustBilgi}>
        <Text style={stil.binaAdi} numberOfLines={1}>
          {katilim?.binaAdi ?? 'Bina yok'}
        </Text>
        <Text style={stil.binaKodu}>{katilim ? `Kod: ${katilim.binaKodu}` : 'Henüz bir binaya katılmadın'}</Text>
        <View style={[stil.pill, { backgroundColor: baglantiRenk }]}>
          <Text style={stil.pillYazi}>{baglanti}</Text>
        </View>
      </View>

      <Animated.View style={[stil.hero, { backgroundColor: durum.renk, transform: [{ scale: nabiz }] }]}>
        <Text style={stil.heroEtiket}>{durum.etiket}</Text>
        <Text style={stil.heroAlt}>
          {sonuc.oran === null ? 'Algılama hazırlanıyor, telefonu 10 saniye sabit tut' : 'Algılama açık'}
        </Text>
      </Animated.View>

      <View style={stil.kart}>
        <Text style={stil.kartBaslik}>Son 6 saniye</Text>
        <View style={stil.grafik}>
          {grafik.map((deger, sira) => (
            <View
              key={sira}
              style={[
                stil.cubuk,
                {
                  height: Math.min(GRAFIK_BOYU, Math.max(3, deger * GRAFIK_OLCEK)),
                  backgroundColor: deger >= esik ? C.hareket : C.bilgi,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <View style={stil.satir}>
        <View style={[stil.kart, stil.yarim]}>
          <Text style={stil.etiket}>Anlık titreşim</Text>
          <Text style={stil.deger}>{sonuc.titresim.toFixed(3)}</Text>
          <Text style={stil.birim}>g</Text>
        </View>
        <View style={[stil.kart, stil.yarim]}>
          <Text style={stil.etiket}>Kayıtlı eşik</Text>
          <Text style={stil.deger}>{esik}</Text>
          <Text style={stil.birim}>g</Text>
        </View>
      </View>

      <View style={stil.kart}>
        <Text style={stil.kartBaslik}>Eşik ayarı</Text>
        <Text style={stil.bilgi}>
          {ONERILEN_ESIK !== null
            ? `Önerilen değer: ${ONERILEN_ESIK} g`
            : 'Önerilen değer henüz belirlenmedi.'}
        </Text>
        {esik !== ONERILEN_ESIK ? (
          <Text style={stil.uyari}>Bu telefonda önerilen değerden farklı bir eşik kayıtlı.</Text>
        ) : null}
        <TextInput
          style={stil.girdi}
          value={esikGirdi}
          onChangeText={setEsikGirdi}
          keyboardType="decimal-pad"
          placeholder={`Yeni değer, örnek: ${ONERILEN_ESIK}`}
          placeholderTextColor={C.soluk}
        />
        {esikHata ? <Text style={stil.hata}>{esikHata}</Text> : null}
        <Pressable
          onPress={esikUygula}
          style={({ pressed }) => [stil.dugme, pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}
        >
          <Text style={stil.dugmeYazi}>Eşiği kaydet</Text>
        </Pressable>
      </View>

      {haberHatasi ? (
        <View style={stil.hataKutu}>
          <Text style={stil.hataKutuYazi}>{haberHatasi}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const stil = StyleSheet.create({
  zemin: { flex: 1, backgroundColor: C.zemin },
  icerik: { padding: 16, paddingBottom: 40, gap: 14 },

  ustBilgi: { gap: 6, paddingVertical: 4 },
  binaAdi: { fontSize: 26, fontWeight: '800', color: C.yazi },
  binaKodu: { fontSize: 16, color: C.soluk },
  pill: { alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999, marginTop: 4 },
  pillYazi: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

  hero: {
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
  },
  heroEtiket: { fontSize: 40, fontWeight: '900', color: '#FFFFFF', letterSpacing: 1 },
  heroAlt: { fontSize: 16, color: '#FFFFFF', textAlign: 'center', lineHeight: 22 },

  kart: {
    backgroundColor: C.kart,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: C.kenar,
    gap: 10,
  },
  kartBaslik: { fontSize: 18, fontWeight: '700', color: C.yazi },

  grafik: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: GRAFIK_BOYU,
    backgroundColor: '#0F1522',
    borderRadius: 12,
    padding: 8,
  },
  cubuk: { width: 3, borderRadius: 2 },

  satir: { flexDirection: 'row', gap: 12 },
  yarim: { flex: 1, alignItems: 'flex-start', gap: 2 },
  etiket: { fontSize: 15, color: C.soluk, fontWeight: '600' },
  deger: { fontSize: 30, fontWeight: '800', color: C.yazi },
  birim: { fontSize: 15, color: C.soluk },

  bilgi: { fontSize: 15, color: C.soluk, lineHeight: 21 },
  uyari: { fontSize: 15, color: C.hareket, fontWeight: '600', lineHeight: 21 },
  girdi: {
    backgroundColor: '#0F1522',
    borderWidth: 1.5,
    borderColor: C.kenar,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 18,
    color: C.yazi,
  },
  hata: { fontSize: 15, color: C.sarsinti, fontWeight: '700' },
  dugme: {
    backgroundColor: C.vurgu,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  dugmeYazi: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },

  hataKutu: {
    backgroundColor: '#3B0D0D',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: C.sarsinti,
  },
  hataKutuYazi: { fontSize: 15, color: '#FECACA', lineHeight: 21 },
});