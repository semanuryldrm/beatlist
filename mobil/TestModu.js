import { useRef, useState } from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, Share } from 'react-native';
import { Accelerometer } from 'expo-sensors';

const ETIKETLER = ['sallama', 'masaya_vurma', 'dusurme', 'yurume'];

export default function TestModu({ geriDon }) {
  const [kayitta, setKayitta] = useState(false);
  const [etiket, setEtiket] = useState(ETIKETLER[0]);
  const [adet, setAdet] = useState(0);

  const kayitlar = useRef([]);
  const etiketRef = useRef(ETIKETLER[0]);
  const aboneRef = useRef(null);

  function etiketSec(yeni) {
    setEtiket(yeni);
    etiketRef.current = yeni;
  }

  function kaydiBaslat() {
    Accelerometer.setUpdateInterval(20); // hedef 50 Hz
    aboneRef.current = Accelerometer.addListener(({ x, y, z }) => {
      kayitlar.current.push({
        t: Date.now(),
        etiket: etiketRef.current,
        x: Number(x.toFixed(5)),
        y: Number(y.toFixed(5)),
        z: Number(z.toFixed(5)),
      });
      setAdet(kayitlar.current.length);
    });
    setKayitta(true);
  }

  function kaydiDurdur() {
    aboneRef.current?.remove();
    aboneRef.current = null;
    setKayitta(false);
  }

  async function disaAktar() {
    if (kayitlar.current.length === 0) return;
    const veri = JSON.stringify(kayitlar.current);
    await Share.share({
      title: 'BeatList test kaydı',
      message: veri,
    });
  }

  function temizle() {
    kayitlar.current = [];
    setAdet(0);
  }

  return (
    <ScrollView contentContainerStyle={styles.kapsayici}>
      <Text style={styles.baslik}>Test modu</Text>
      <Text style={styles.metin}>Bu ekran yalnızca eşik kayıtları içindir.</Text>

      <Text style={styles.etiketBaslik}>Hareket etiketi</Text>
      <View style={styles.etiketSatir}>
        {ETIKETLER.map((e) => (
          <Pressable
            key={e}
            style={[styles.etiket, etiket === e && styles.etiketSecili]}
            onPress={() => etiketSec(e)}
            disabled={kayitta}
          >
            <Text style={[styles.etiketYazi, etiket === e && styles.etiketYaziSecili]}>{e}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.bilgi}>Kayıt sayısı: {adet}</Text>

      <Pressable
        style={[styles.dugme, { backgroundColor: kayitta ? '#555' : '#b71c1c' }]}
        onPress={kayitta ? kaydiDurdur : kaydiBaslat}
      >
        <Text style={styles.dugmeYazi}>{kayitta ? 'Kaydı durdur' : 'Kaydı başlat'}</Text>
      </Pressable>

      <Pressable style={styles.ikincil} onPress={disaAktar} disabled={kayitta || adet === 0}>
        <Text style={styles.ikincilYazi}>Dışa aktar</Text>
      </Pressable>

      <Pressable style={styles.ikincil} onPress={temizle} disabled={kayitta}>
        <Text style={styles.ikincilYazi}>Kayıtları temizle</Text>
      </Pressable>

      <Pressable style={styles.geriDugme} onPress={() => { kaydiDurdur(); geriDon(); }}>
        <Text style={styles.geriYazi}>Ana ekrana dön</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  kapsayici: { alignItems: 'center', padding: 24, paddingTop: 80 },
  baslik: { fontSize: 28, fontWeight: 'bold', marginBottom: 8 },
  metin: { fontSize: 15, color: '#666', marginBottom: 20, textAlign: 'center' },
  etiketBaslik: { fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  etiketSatir: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 16 },
  etiket: { borderWidth: 1, borderColor: '#999', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12 },
  etiketSecili: { backgroundColor: '#b71c1c', borderColor: '#b71c1c' },
  etiketYazi: { color: '#333', fontSize: 14 },
  etiketYaziSecili: { color: '#fff', fontWeight: 'bold' },
  bilgi: { fontSize: 18, marginBottom: 16 },
  dugme: { paddingVertical: 16, paddingHorizontal: 48, borderRadius: 8, marginBottom: 12 },
  dugmeYazi: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  ikincil: { borderWidth: 1, borderColor: '#b71c1c', paddingVertical: 12, paddingHorizontal: 40, borderRadius: 8, marginBottom: 10 },
  ikincilYazi: { color: '#b71c1c', fontSize: 16, fontWeight: 'bold' },
  geriDugme: { marginTop: 20, paddingVertical: 10 },
  geriYazi: { color: '#555', fontSize: 15 },
});