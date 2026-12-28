import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { yerelBildirimGoster } from '../src/bildirim';
import { ayarGeldi } from '../src/binaAyari';
import { BaglantiDurumu, canliBaglan, canliMesajGonder } from '../src/canliBaglanti';
import { alarmAcildi, arkaPlandaGoster, kapaliykenGelenAlarmiDinle } from '../src/depremAlarmi';
import { kayitliTelefonuTanit, yenidenKatil } from '../src/katilim';

export default function Duzen() {
  const router = useRouter();
  const yol = useRef('/');
  yol.current = usePathname();
  const [baglanti, setBaglanti] = useState('Bağlanıyor...');
  const sonAlarm = useRef(null);
  const bekleyenCevap = useRef(null);

  /** Alarm ekranını açar. Bu alarm daha önce geldiyse bir şey yapmaz, false döner. */
  function alarmiAc(alarm) {
    // Alarm numarası sunucu yeniden başlayınca başa döner, karar zamanı ise her alarmda farklıdır
    if (alarm.kararZamani === sonAlarm.current) return false;
    sonAlarm.current = alarm.kararZamani;
    alarmAcildi(alarm);
    // Önceki alarm ekranı kapatılmadıysa üstüne ikincisi açılmaz
    if (yol.current !== '/alarm') router.navigate('/alarm');
    return true;
  }

  /** Sunucuya "alarm bende başladı" der. Bağlantı henüz yoksa kurulunca söyler. */
  function basladiDe(alarmId) {
    if (!canliMesajGonder({ tip: 'alarm-basladi', alarmId })) bekleyenCevap.current = alarmId;
  }

  // Bağlantı burada durur, böylece hangi ekran açık olursa olsun alarm gelir
  useEffect(() => {
    function katilmaEkraniniAc(hata) {
      console.warn(hata);
      if (yol.current !== '/binaya-katil') router.navigate('/binaya-katil');
    }

    const kapat = canliBaglan((mesaj) => {
      // Sunucu yeniden başladıysa telefonu tanımaz, saklanan bina koduyla yeniden katılırız
      if (mesaj.tip === 'hata') {
        yenidenKatil().catch(katilmaEkraniniAc);
      }
      // Bağlanınca ve yönetici ayarı değiştirince gelir
      if (mesaj.tip === 'ayar') {
        ayarGeldi(mesaj);
        if (bekleyenCevap.current !== null) basladiDe(bekleyenCevap.current);
        bekleyenCevap.current = null;
      }
      if (mesaj.tip !== 'alarm') return;
      // Uygulama arka plandaysa ekranı bildirim açar, alarm ekranı o zaman gelir
      if (AppState.currentState !== 'active' && arkaPlandaGoster(mesaj)) {
        basladiDe(mesaj.alarmId);
        return;
      }
      if (!alarmiAc(mesaj)) return;
      basladiDe(mesaj.alarmId);
      yerelBildirimGoster('DEPREM UYARISI', 'Çök, kapan, tutun').catch(console.warn);
    }, setBaglanti);
    kayitliTelefonuTanit().catch(katilmaEkraniniAc);
    return kapat;
  }, [router]);

  // Uygulama kapalıyken gelen alarm: kilitli ekranda kendiliğinden, yoksa bildirime dokununca açılır
  useEffect(
    () =>
      kapaliykenGelenAlarmiDinle((alarm) => {
        if (alarmiAc(alarm)) basladiDe(alarm.alarmId);
      }),
    [router],
  );

  return (
    <BaglantiDurumu.Provider value={baglanti}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </BaglantiDurumu.Provider>
  );
}
