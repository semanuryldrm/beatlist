import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';
import { binayaKatil } from '../src/katilim';
import { RENKLER } from '../src/renkler';

export default function BinayaKatil() {
  const router = useRouter();
  const [kod, setKod] = useState('');
  const [durum, setDurum] = useState('');
  const [kameraAcik, setKameraAcik] = useState(false);
  const [kameraIzni, kameraIzniIste] = useCameraPermissions();
  const okundu = useRef(false);

  async function katil() {
    const temizKod = kod.trim().toUpperCase();
    if (!temizKod) {
      setDurum('Lütfen bina kodunu yaz.');
      return;
    }

    setDurum('Katılınıyor...');
    try {
      await binayaKatil(temizKod);
      router.replace('/ana-ekran');
    } catch (hata) {
      setDurum(
        hata.message === 'Network request failed'
          ? 'Sunucuya ulaşılamadı. Adresi ve ağı kontrol et.'
          : hata.message,
      );
    }
  }

  function kamerayiAc() {
    okundu.current = false;
    setKameraAcik(true);
  }

  function qrOkundu({ data }) {
    // Kamera aynı QR'ı defalarca okur, yalnızca ilkini alıyoruz
    if (okundu.current) return;
    okundu.current = true;
    setKod(data.trim().toUpperCase());
    setKameraAcik(false);
    setDurum('QR okundu. Katıl düğmesine bas.');
  }

  if (kameraAcik && !kameraIzni?.granted) {
    return (
      <Ekran
        baslik="Kamera izni"
        aciklama="QR okumak için kamera izni gerekiyor."
        buyuk
        geri={() => setKameraAcik(false)}
      >
        <Dugme yazi="İzin ver" onPress={kameraIzniIste} />
        <Dugme ikincil yazi="Geri dön" onPress={() => setKameraAcik(false)} />
      </Ekran>
    );
  }

  if (kameraAcik) {
    return (
      <View style={stil.kameraEkrani}>
        <CameraView
          style={stil.kamera}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={qrOkundu}
        />
        <View style={stil.kameraAlt}>
          <Text style={stil.kameraYazi}>QR kodu kareye hizala</Text>
          <Dugme ikincil yazi="Kapat" onPress={() => setKameraAcik(false)} />
        </View>
      </View>
    );
  }

  return (
    <Ekran baslik="Binaya katıl" aciklama="Bina kodunu yaz ya da QR kodu okut." buyuk>
      <TextInput
        style={stil.girdi}
        value={kod}
        onChangeText={setKod}
        placeholder="Örnek: MS35MB"
        placeholderTextColor={RENKLER.soluk}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      {durum ? <Text style={stil.durum}>{durum}</Text> : null}
      <Dugme yazi="Katıl" onPress={katil} />
      <Dugme ikincil yazi="QR ile tara" onPress={kamerayiAc} />
    </Ekran>
  );
}

const stil = StyleSheet.create({
  girdi: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: RENKLER.kutu,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    color: RENKLER.yazi,
  },
  durum: { fontSize: 16, color: RENKLER.soluk },
  kameraEkrani: { flex: 1, backgroundColor: '#000000' },
  kamera: { flex: 1 },
  kameraAlt: { position: 'absolute', bottom: 48, left: 24, right: 24, gap: 16 },
  kameraYazi: { fontSize: 18, textAlign: 'center', color: '#FFFFFF' },
});
