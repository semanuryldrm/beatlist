import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ayariKaydet, ayariOku } from '../src/binaAyari';
import { RENKLER } from '../src/renkler';

/**
 * Yöneticinin bütün bina için değiştirdiği bir ayar. Çubuk bırakılınca sunucuya kaydedilir.
 * Kaydırılmadığı sürece hep sunucudaki değeri gösterir.
 * @param {string} alan sunucudaki adı: alarmBeklemeSn ya da esikG
 * @param {number} deger sunucudaki güncel değer
 * @param {(deger: number) => string} yaz değeri ekrana yazılacak hâle getirir
 */
export function AyarCubugu({ binaKodu, alan, deger, baslik, aciklama, enAz, enCok, adim, yaz }) {
  const [secilen, setSecilen] = useState(null); // yalnızca kaydırırken ve kaydederken dolu
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [kaydedilemeyen, setKaydedilemeyen] = useState(null);
  const gorunen = secilen ?? deger;
  // Cevap yolda kaybolduysa değer yine de kaydedilmiş olabilir, o zaman hata yazılmaz
  const hata = kaydedilemeyen !== null && kaydedilemeyen !== deger;

  async function kaydet(yeniDeger) {
    const yeni = yuvarla(yeniDeger);
    setKaydedilemeyen(null);
    if (yeni === deger) return setSecilen(null);
    setSecilen(yeni);
    setKaydediliyor(true);
    try {
      await ayariKaydet(binaKodu, alan, yeni);
    } catch {
      await ayariOku(binaKodu).catch(() => {});
      setKaydedilemeyen(yeni);
    }
    setSecilen(null);
    setKaydediliyor(false);
  }

  return (
    <View style={stil.kart}>
      <View style={stil.satir}>
        <Text style={stil.baslik}>{baslik}</Text>
        <Text style={stil.deger}>{yaz(gorunen)}</Text>
      </View>
      <Slider
        style={stil.cubuk}
        minimumValue={enAz}
        maximumValue={enCok}
        step={adim}
        value={gorunen}
        disabled={kaydediliyor}
        onValueChange={(yeni) => setSecilen(yuvarla(yeni))}
        onSlidingComplete={kaydet}
        minimumTrackTintColor={RENKLER.ana}
        maximumTrackTintColor="#B8C5DA"
        thumbTintColor={RENKLER.ana}
        accessibilityLabel={baslik}
      />
      <View style={stil.satir}>
        <Text style={stil.not}>{yaz(enAz)}</Text>
        <Text style={stil.not}>{yaz(enCok)}</Text>
      </View>
      {hata ? <Text style={stil.hata}>Kaydedilemedi, şu an {yaz(deger)}.</Text> : null}
      <Text style={stil.not}>{aciklama}</Text>
    </View>
  );
}

/** Çubuk 0,1 yerine 0,10000000149 verebilir */
function yuvarla(deger) {
  return Number(deger.toFixed(2));
}

const stil = StyleSheet.create({
  kart: { gap: 6, padding: 16, borderRadius: 18, backgroundColor: RENKLER.kutu },
  satir: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  baslik: { flex: 1, fontSize: 18, fontWeight: '800', color: RENKLER.yazi },
  deger: { flexShrink: 0, fontSize: 26, fontWeight: '900', color: RENKLER.yazi },
  cubuk: { width: '100%', height: 40 },
  not: { fontSize: 15, color: RENKLER.soluk },
  hata: { fontSize: 15, fontWeight: '700', color: RENKLER.alarm },
});
