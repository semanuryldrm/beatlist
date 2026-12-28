import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AyarCubugu } from '../bilesenler/AyarCubugu';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';
import { katilimGetir } from '../src/bina';
import {
  ayariOku,
  binaSec,
  EN_BUYUK_ESIK,
  EN_KUCUK_ESIK,
  gYaz,
  ONERILEN_ESIK,
  useBinaAyari,
} from '../src/binaAyari';
import { binayaKatil } from '../src/katilim';
import { RENKLER } from '../src/renkler';
import { istek } from '../src/sunucu';

const YENILEME_MS = 3000;

export default function Yonetici() {
  const [bina, setBina] = useState(null); // { ad, kod, qr }
  const [ad, setAd] = useState('');
  const [kod, setKod] = useState('');
  const [telefonlar, setTelefonlar] = useState([]);
  const [alarmlar, setAlarmlar] = useState([]);
  const [hata, setHata] = useState('');
  const [qrBuyuk, setQrBuyuk] = useState(false);

  // Bu telefon daha önce yönetici olduysa kendi binası doğrudan açılır
  useEffect(() => {
    katilimGetir()
      .then((kayitli) => {
        if (kayitli?.rol !== 'yonetici') return null;
        binaSec(kayitli.binaKodu);
        return istek(`/binalar/${kayitli.binaKodu}`);
      })
      .then(setBina)
      .catch((sorun) => setHata(sorun.message));
  }, []);

  // Listeler yalnızca bu ekran öndeyken yenilenir
  useFocusEffect(
    useCallback(() => {
      if (!bina) return;
      let acik = true;

      async function yenile() {
        try {
          const [yeniTelefonlar, yeniAlarmlar] = await Promise.all([
            istek(`/binalar/${bina.kod}/telefonlar`),
            istek(`/binalar/${bina.kod}/alarmlar`),
            // Çubuklar başka yöneticinin değişikliğini de göstersin
            ayariOku(bina.kod),
          ]);
          if (!acik) return;
          setTelefonlar(yeniTelefonlar);
          setAlarmlar(yeniAlarmlar);
          setHata('');
        } catch (sorun) {
          if (acik) setHata(`Liste yenilenemedi: ${sorun.message}`);
        }
      }

      yenile();
      const zamanlayici = setInterval(yenile, YENILEME_MS);
      return () => {
        acik = false;
        clearInterval(zamanlayici);
      };
    }, [bina]),
  );

  /** Binayı açar ve bu telefonu yönetici olarak kaydeder. */
  async function binayiAc(binaIstegi) {
    setHata('');
    try {
      const yeni = await binaIstegi();
      await binayaKatil(yeni.kod, 'yonetici');
      setBina(yeni);
    } catch (sorun) {
      setHata(sorun.message);
    }
  }

  function binaOlustur() {
    if (!ad.trim()) return setHata('Bina adını yaz.');
    binayiAc(() => istek('/binalar', { ad: ad.trim() }));
  }

  function binaBul() {
    if (!kod.trim()) return setHata('Bina kodunu yaz.');
    binayiAc(() => istek(`/binalar/${encodeURIComponent(kod.trim().toUpperCase())}`));
  }

  function binadanCik() {
    setBina(null);
    setTelefonlar([]);
    setAlarmlar([]);
    setHata('');
  }

  return (
    <Ekran baslik={bina ? bina.ad : 'Yönetici'} aciklama={bina ? null : 'Yeni bina oluştur ya da var olan binayı aç.'}>
      <ScrollView contentContainerStyle={stil.icerik} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {hata ? <Text style={stil.hata}>{hata}</Text> : null}

        {bina ? (
          <>
            <Pressable accessibilityRole="button" style={stil.bina} onPress={() => setQrBuyuk(!qrBuyuk)}>
              <Image
                source={{ uri: bina.qr }}
                style={qrBuyuk ? stil.buyukQr : stil.qr}
                accessibilityLabel="Bina QR kodu"
              />
              <View>
                <Text style={stil.not}>Bina kodu</Text>
                <Text style={stil.kod}>{bina.kod}</Text>
                <Text style={stil.not}>Katılmak için okut</Text>
                <Text style={stil.not}>{qrBuyuk ? 'Küçültmek için dokun' : 'Büyütmek için dokun'}</Text>
              </View>
            </Pressable>

            <Text style={stil.baslik}>Telefonlar ({telefonlar.length})</Text>
            {telefonlar.map((telefon) => (
              <View key={telefon.id} style={stil.satir}>
                <Text style={stil.yazi}>
                  {telefon.id}. telefon, {telefon.tur === 'ios' ? 'iPhone' : 'Android'}
                  {telefon.rol === 'yonetici' ? ' (yönetici)' : ''}
                </Text>
                <Text style={[stil.baglanti, { color: telefon.bagli ? RENKLER.yesil : RENKLER.alarm }]}>
                  {telefon.bagli ? 'bağlı' : 'bağlı değil'}
                </Text>
              </View>
            ))}

            <BinaAyarlari key={bina.kod} binaKodu={bina.kod} />

            <Text style={stil.baslik}>Alarm geçmişi</Text>
            {alarmlar.length === 0 ? <Text style={stil.yazi}>Henüz alarm yok.</Text> : null}
            {alarmlar.map((alarm) => (
              <View key={alarm.id} style={stil.kart}>
                <Text style={stil.saat}>{saatYaz(alarm.kararZamani)}</Text>
                {alarm.gecikmeler.map((gecikme) => (
                  <View key={gecikme.telefonId} style={stil.gecikme}>
                    <Text style={stil.yazi}>{gecikme.telefonId}. telefon</Text>
                    <View style={stil.sureler}>
                      <Text style={stil.sure}>{sureYaz(gecikme.ikinciHaberden)}</Text>
                      {gecikme.ilkHaberden === null ? null : (
                        <Text style={stil.not}>ilk haberden {sureYaz(gecikme.ilkHaberden)}</Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            ))}
            <Text style={stil.not}>Büyük süre, ikinci telefonun haberinden alarmın başlamasına kadardır.</Text>

            <Dugme ikincil yazi="Başka bina aç" onPress={binadanCik} />
          </>
        ) : (
          <>
            <TextInput
              style={stil.girdi}
              value={ad}
              onChangeText={setAd}
              placeholder="Yeni binanın adı"
              placeholderTextColor={RENKLER.soluk}
            />
            <Dugme yazi="Bina oluştur" onPress={binaOlustur} />

            <Text style={stil.baslik}>Var olan bina</Text>
            <TextInput
              style={stil.girdi}
              value={kod}
              onChangeText={setKod}
              placeholder="Bina kodu, örnek: BEAT26"
              placeholderTextColor={RENKLER.soluk}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <Dugme yazi="Binayı aç" onPress={binaBul} />
          </>
        )}
      </ScrollView>
    </Ekran>
  );
}

/** Sunucunun göndermediği ayarın çubuğu gösterilmez, ekranın kalanı çalışır. */
function BinaAyarlari({ binaKodu }) {
  const { alarmBeklemeSn, esikG } = useBinaAyari();
  const bekleme = Number.isFinite(alarmBeklemeSn);
  const esik = Number.isFinite(esikG);
  if (!bekleme && !esik) return null;
  return (
    <>
      <Text style={stil.baslik}>Bina ayarları</Text>
      <Text style={stil.not}>Bu binadaki bütün telefonlar için geçerlidir.</Text>
      {bekleme ? (
        <AyarCubugu
          binaKodu={binaKodu}
          alan="alarmBeklemeSn"
          deger={alarmBeklemeSn}
          baslik="Yeni alarm için bekleme"
          aciklama="Alarm çaldıktan sonra bu süre dolmadan yenisi çalmaz."
          enAz={10}
          enCok={60}
          adim={5}
          yaz={(saniye) => `${saniye} sn`}
        />
      ) : null}
      {esik ? (
        <AyarCubugu
          binaKodu={binaKodu}
          alan="esikG"
          deger={esikG}
          baslik="Eşik değeri"
          aciklama={`Önerilen: ${gYaz(ONERILEN_ESIK)}. Küçüldükçe daha hafif sarsıntılar da alarm verebilir.`}
          enAz={EN_KUCUK_ESIK}
          enCok={EN_BUYUK_ESIK}
          adim={0.01}
          yaz={(g) => gYaz(g.toFixed(2))}
        />
      ) : null}
    </>
  );
}

/** 1240 -> "1,24 sn". Cevap yollamayan telefonda süre null gelir. */
function sureYaz(ms) {
  return ms === null ? 'cevap yok' : `${(ms / 1000).toFixed(2).replace('.', ',')} sn`;
}

function saatYaz(zaman) {
  const tarih = new Date(zaman);
  return [tarih.getHours(), tarih.getMinutes(), tarih.getSeconds()]
    .map((sayi) => String(sayi).padStart(2, '0'))
    .join(':');
}

// Yazılar büyük, çünkü bu ekran sunumda yansıtılacak
const stil = StyleSheet.create({
  icerik: { gap: 12, paddingTop: 12, paddingBottom: 32 },
  hata: { fontSize: 17, fontWeight: '700', color: RENKLER.alarm },
  bina: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  qr: { width: 120, height: 120 },
  buyukQr: { width: 290, height: 290 },
  kod: { fontSize: 34, fontWeight: '900', letterSpacing: 2, color: RENKLER.yazi },
  baslik: { marginTop: 10, fontSize: 22, fontWeight: '800', color: RENKLER.yazi },
  satir: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 4,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DCE4F0',
  },
  yazi: { fontSize: 18, color: RENKLER.yazi },
  baglanti: { fontSize: 18, fontWeight: '800' },
  kart: { gap: 8, padding: 16, borderRadius: 18, backgroundColor: RENKLER.kutu },
  saat: { fontSize: 20, fontWeight: '800', color: RENKLER.yazi },
  gecikme: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sureler: { alignItems: 'flex-end' },
  sure: { fontSize: 26, fontWeight: '900', color: RENKLER.yazi },
  not: { fontSize: 15, color: RENKLER.soluk },
  girdi: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: RENKLER.kutu,
    fontSize: 20,
    color: RENKLER.yazi,
  },
});
