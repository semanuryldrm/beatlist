import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RENKLER } from '../src/renkler';
import { istek } from '../src/sunucu';

/**
 * Yöneticinin bütün bina için değiştirdiği bir ayar. Çubuk bırakılınca sunucuya kaydedilir,
 * kaydedilemezse eski değerine döner.
 * @param {string} alan sunucudaki adı: alarmBeklemeSn ya da esikG
 * @param {(deger: number) => string} yaz değeri ekrana yazılacak hâle getirir
 */
export function AyarCubugu({ binaKodu, alan, ilkDeger, baslik, aciklama, enAz, enCok, adim, yaz }) {
  const [kayitli, setKayitli] = useState(ilkDeger);
  const [secilen, setSecilen] = useState(ilkDeger);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hata, setHata] = useState('');

  async function kaydet(deger) {
    const yeni = yuvarla(deger);
    if (yeni === kayitli) return;
    setHata('');
    setKaydediliyor(true);
    try {
      const bina = await istek(`/binalar/${binaKodu}`, { [alan]: yeni }, 'PATCH');
      setKayitli(bina[alan]);
      setSecilen(bina[alan]);
    } catch {
      setSecilen(kayitli);
      setHata(`Kaydedilemedi, ${yaz(kayitli)} olarak kaldı.`);
    } finally {
      setKaydediliyor(false);
    }
  }

  return (
    <View style={stil.kart}>
      <View style={stil.satir}>
        <Text style={stil.baslik}>{baslik}</Text>
        <Text style={stil.deger}>{yaz(secilen)}</Text>
      </View>
      <Slider
        style={stil.cubuk}
        minimumValue={enAz}
        maximumValue={enCok}
        step={adim}
        value={secilen}
        disabled={kaydediliyor}
        onValueChange={(deger) => setSecilen(yuvarla(deger))}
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
      {hata ? <Text style={stil.hata}>{hata}</Text> : null}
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
