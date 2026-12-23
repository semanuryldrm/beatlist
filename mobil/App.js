import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, Pressable, TextInput, Platform, ScrollView, AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Accelerometer } from 'expo-sensors';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import TestModu from './TestModu';


// MacBook'un IP adresini yazın: ipconfig getifaddr en0
const SUNUCU_ADRESI =  'ws://10.8.58.33:8080';

// Geçici eşik ve grafik ölçeği. Gerçek değeri K1 ve K2 test kayıtlarıyla belirleyecek.
const ESIK = 0.02;          // g cinsinden; bu değerin altı "sabit" sayılır
const GRAFIK_OLCEK = 1500;  // 0.1 g = 150 piksel
const GRAFIK_CUBUK = 60;    // ekranda gösterilen sütun sayısı
const TAMPON_BOYU = 50;     // 50 Hz'de yaklaşık 1 saniye

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const [ekran, setEkran] = useState('giris'); // 'giris' | 'katil' | 'ana'
  const [izinDurumu, setIzinDurumu] = useState('İzin isteniyor...');
  const [baglanti, setBaglanti] = useState('Bağlanıyor...');
  const [alarm, setAlarm] = useState(null);
  const [binaKodu, setBinaKodu] = useState('');
  const [girilenKod, setGirilenKod] = useState('');
  const [katilmaDurumu, setKatilmaDurumu] = useState('');
  const [kameraAcik, setKameraAcik] = useState(false);
  const [kameraIzni, kameraIzniIste] = useCameraPermissions();
  const [onPlanda, setOnPlanda] = useState(true);

  // M5 durumları
  const [grafikVeri, setGrafikVeri] = useState([]);
  const [sabit, setSabit] = useState(true);
  const [ortalama, setOrtalama] = useState(0);

  const sonAlarmNo = useRef(null);
  const wsRef = useRef(null);
  const yenidenDeneZamanlayici = useRef(null);
  const taramaKilidi = useRef(false);
  const ivmeTampon = useRef([]);

  // Bildirim izni (M2)
  useEffect(() => {
    (async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      setIzinDurumu(status === 'granted' ? 'İzin verildi' : 'İzin verilmedi');
    })();
  }, []);

  // WebSocket bağlantısı ve alarm (M3)
  useEffect(() => {
    let kapandi = false;

    async function alarmiBaslat(veri) {
      setAlarm(veri);
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'DEPREM UYARISI',
          body: 'Çök, kapan, tutun',
          sound: 'default',
        },
        trigger: null,
      });
    }

    function baglan() {
      if (kapandi) return;
      setBaglanti('Bağlanıyor...');

      const ws = new WebSocket(SUNUCU_ADRESI);
      wsRef.current = ws;

      ws.onopen = () => setBaglanti('Sunucuya bağlı');

      ws.onmessage = (olay) => {
        let veri;
        try {
          veri = JSON.parse(olay.data);
        } catch {
          return;
        }
        if (veri.tip === 'alarm' && veri.alarmNo !== sonAlarmNo.current) {
          sonAlarmNo.current = veri.alarmNo;
          alarmiBaslat(veri);
        }
      };

      ws.onerror = () => {};

      ws.onclose = () => {
        if (kapandi) return;
        setBaglanti('Bağlantı koptu, yeniden deneniyor...');
        yenidenDeneZamanlayici.current = setTimeout(baglan, 2000);
      };
    }

    baglan();

    return () => {
      kapandi = true;
      clearTimeout(yenidenDeneZamanlayici.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  // İvmeölçer ve grafik (M5). Yalnızca ana ekrandayken çalışır.
  useEffect(() => {
    if (ekran !== 'ana') return;

    Accelerometer.setUpdateInterval(20); // hedef 50 Hz, cihaza göre değişebilir

    const abonelik = Accelerometer.addListener(({ x, y, z }) => {
      // Yerçekimi (yaklaşık 1 g) çıkarılır, geriye titreşim kalır
      const titresim = Math.abs(Math.sqrt(x * x + y * y + z * z) - 1);
      const tampon = ivmeTampon.current;
      tampon.push(titresim);
      if (tampon.length > TAMPON_BOYU) tampon.shift();
    });

    // Ekran her 100 ms'de bir güncellenir, her ölçüm için yeniden çizilmez
    const zamanlayici = setInterval(() => {
      const tampon = ivmeTampon.current;
      if (tampon.length === 0) return;

      const ort = tampon.reduce((t, v) => t + v, 0) / tampon.length;
      const enBuyuk = Math.max(...tampon);

      setOrtalama(ort);
      setSabit(ort < ESIK);
      setGrafikVeri((onceki) => [...onceki.slice(-(GRAFIK_CUBUK - 1)), enBuyuk]);
      // Ana ekrandaki interval içinde, sabit değişimini kontrol ettiğiniz yerde:
if (ortalama >= ESIK && wsRef.current?.readyState === WebSocket.OPEN) {
  wsRef.current.send(JSON.stringify({
    tip: 'sarsinti',
    binaKodu,
    zaman: Date.now(),
  }));
}
    }, 100);

    return () => {
      abonelik.remove();
      clearInterval(zamanlayici);
      ivmeTampon.current = [];
    };
  }, [ekran]);

  // Bina koduyla katılma (M4, geçici biçim)
  function binayaKatil() {
    const kod = girilenKod.trim().toUpperCase();
    if (!kod) {
      setKatilmaDurumu('Lütfen bina kodunu yazın.');
      return;
    }
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setKatilmaDurumu('Sunucuya bağlı değil, tekrar deneyin.');
      return;
    }
    // GEÇİCİ BİÇİM: K5 ve K6 ile kesinleşince değişecek
    ws.send(
      JSON.stringify({
        tip: 'katil',
        binaKodu: kod,
        telefonTuru: Platform.OS === 'ios' ? 'iphone' : 'android',
      })
    );
    setBinaKodu(kod);
    setKatilmaDurumu('');
    setEkran('ana');
  }

  // QR okunduğunda kodu doldurur (M4)
  function qrOkundu({ data }) {
    if (taramaKilidi.current) return;
    taramaKilidi.current = true;
    setGirilenKod(String(data).trim().toUpperCase());
    setKameraAcik(false);
    setKatilmaDurumu('QR okundu. Katıl düğmesine basın.');
    setTimeout(() => {
      taramaKilidi.current = false;
    }, 2000);
  }

  // Alarm ekranı (M3). Alarm her ekranın üstünde açılır.
  if (alarm) {
    return (
      <View style={styles.alarmKapsayici}>
        <StatusBar style="light" />
        <Text style={styles.alarmBaslik}>DEPREM{'\n'}UYARISI</Text>
        <Text style={styles.alarmMetin}>Çök, kapan, tutun</Text>
        <Pressable style={styles.kapatDugme} onPress={() => setAlarm(null)}>
          <Text style={styles.dugmeYazi}>Kapat</Text>
        </Pressable>
      </View>
    );
  }

  if (ekran === 'giris') {
    return (
      <View style={styles.kapsayici}>
        <Text style={styles.baslik}>BeatList</Text>
        <Text style={styles.metin}>Deprem sırasında binadaki herkesi uyarır.</Text>
        <Text style={styles.izin}>{izinDurumu}</Text>
        <Text style={styles.izin}>{baglanti}</Text>
        <Pressable style={styles.dugme} onPress={() => setEkran('katil')}>
          <Text style={styles.dugmeYazi}>Başla</Text>
        </Pressable>
        <StatusBar style="auto" />
      </View>
    );
  }

  if (ekran === 'katil') {
    if (kameraAcik) {
      if (!kameraIzni) {
        return (
          <View style={styles.kapsayici}>
            <Text style={styles.izin}>Kamera hazırlanıyor...</Text>
          </View>
        );
      }
      if (!kameraIzni.granted) {
        return (
          <View style={styles.kapsayici}>
            <Text style={styles.metin}>QR okumak için kamera izni gerekiyor.</Text>
            <Pressable style={styles.dugme} onPress={kameraIzniIste}>
              <Text style={styles.dugmeYazi}>İzin ver</Text>
            </Pressable>
            <Pressable style={styles.ikincilDugme} onPress={() => setKameraAcik(false)}>
              <Text style={styles.ikincilYazi}>Geri dön</Text>
            </Pressable>
          </View>
        );
      }
      return (
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={qrOkundu}
          />
          <View style={styles.kameraAlt}>
            <Text style={styles.kameraYazi}>QR kodu kareye hizalayın</Text>
            <Pressable style={styles.kapatDugme} onPress={() => setKameraAcik(false)}>
              <Text style={styles.kameraDugmeYazi}>Kapat</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.kapsayici}>
        <Text style={styles.baslik}>Binaya katıl</Text>
        <Text style={styles.metin}>Bina kodunu yazın ya da QR kodu okutun.</Text>
        <TextInput
          style={styles.girdi}
          value={girilenKod}
          onChangeText={setGirilenKod}
          placeholder="Örnek: DENEME-1"
          autoCapitalize="characters"
          autoCorrect={false}
        />
        {katilmaDurumu ? <Text style={styles.izin}>{katilmaDurumu}</Text> : null}
        <Pressable style={styles.dugme} onPress={binayaKatil}>
          <Text style={styles.dugmeYazi}>Katıl</Text>
        </Pressable>
        <Pressable style={styles.ikincilDugme} onPress={() => setKameraAcik(true)}>
          <Text style={styles.ikincilYazi}>QR ile tara</Text>
        </Pressable>
        <Text style={styles.izin}>{baglanti}</Text>
      </View>
    );
  }
  if (ekran === 'test') {
    return <TestModu geriDon={() => setEkran('ana')} />;
  }
  // Ana ekran (M5)
  const dolgu = Array(GRAFIK_CUBUK - grafikVeri.length).fill(0);
  const gosterilecek = [...dolgu, ...grafikVeri];

  return (
    <ScrollView contentContainerStyle={styles.anaKapsayici}>
      <Text style={styles.baslik}>Ana ekran</Text>
      <Text style={styles.izin}>Bina kodu: {binaKodu}</Text>
      <Pressable style={styles.ikincilDugme} onPress={() => setEkran('test')}>
  <Text style={styles.ikincilYazi}>Test modu</Text>
</Pressable>
      <Text style={styles.izin}>{baglanti}</Text>

      <View style={[styles.rozet, { backgroundColor: sabit ? '#2e7d32' : '#e65100' }]}>
        <Text style={styles.rozetYazi}>{sabit ? 'Sabit' : 'Hareketli'}</Text>
      </View>

      <View style={styles.grafikKutu}>
        {gosterilecek.map((deger, i) => {
          const yukseklik = Math.min(150, Math.max(2, deger * GRAFIK_OLCEK));
          return (
            <View
              key={i}
              style={[styles.cubuk, { height: yukseklik, backgroundColor: deger >= ESIK ? '#e65100' : '#90a4ae' }]}
            />
          );
        })}
      </View>
      <Text style={styles.kucukYazi}>Son 6 saniye, titreşim (g)</Text>
      <Text style={styles.kucukYazi}>Ortalama (1 sn): {ortalama.toFixed(4)} g</Text>
      <Text style={styles.kucukYazi}>Geçici eşik: {ESIK} g</Text>

      <Text style={styles.izin}>Sarsıntı algılama ve alarm bu ekranda beklemededir.</Text>
      <StatusBar style="auto" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  kapsayici: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  anaKapsayici: { alignItems: 'center', justifyContent: 'center', padding: 24, paddingTop: 80 },
  baslik: { fontSize: 32, fontWeight: 'bold', marginBottom: 16 },
  metin: { fontSize: 18, textAlign: 'center', marginBottom: 24 },
  izin: { fontSize: 16, color: '#666', marginBottom: 12, textAlign: 'center' },
  kucukYazi: { fontSize: 13, color: '#777', marginBottom: 4 },
  girdi: {
    borderWidth: 1,
    borderColor: '#999',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 20,
    width: '100%',
    marginBottom: 12,
  },
  dugme: { backgroundColor: '#b71c1c', paddingVertical: 16, paddingHorizontal: 48, borderRadius: 8, marginTop: 20 },
  dugmeYazi: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  ikincilDugme: { borderWidth: 1, borderColor: '#b71c1c', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 8, marginTop: 12 },
  ikincilYazi: { color: '#b71c1c', fontSize: 18, fontWeight: 'bold' },
  kameraAlt: { position: 'absolute', bottom: 48, left: 0, right: 0, alignItems: 'center' },
  kameraYazi: { color: '#fff', fontSize: 18, marginBottom: 16 },
  kameraDugmeYazi: { color: '#b71c1c', fontSize: 20, fontWeight: 'bold' },
  rozet: { paddingVertical: 10, paddingHorizontal: 32, borderRadius: 20, marginBottom: 20 },
  rozetYazi: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  grafikKutu: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 150,
    width: '100%',
    backgroundColor: '#f2f2f2',
    borderRadius: 8,
    padding: 6,
    marginBottom: 8,
  },
  cubuk: { width: 3, borderRadius: 1 },
  alarmKapsayici: {
    flex: 1,
    backgroundColor: '#b71c1c',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  alarmBaslik: { color: '#fff', fontSize: 48, fontWeight: 'bold', textAlign: 'center', marginBottom: 24 },
  alarmMetin: { color: '#fff', fontSize: 28, textAlign: 'center', marginBottom: 48 },
  kapatDugme: { backgroundColor: '#fff', paddingVertical: 16, paddingHorizontal: 48, borderRadius: 8 },
});