import { useRouter } from 'expo-router';
import { Dugme } from '../bilesenler/Dugme';
import { Ekran } from '../bilesenler/Ekran';

export default function Giris() {
  const router = useRouter();

  // YAPILACAK (M2): kısa açıklama ve bildirim izni.
  // Aşağıdaki düğmeler şimdilik bütün ekranlara ulaşmak için duruyor.
  return (
    <Ekran baslik="BeatList" aciklama="Binandaki telefonlar sarsıntıyı birlikte algılar.">
      <Dugme yazi="Binaya katıl" onPress={() => router.push('/binaya-katil')} />
      <Dugme yazi="Ana ekran" onPress={() => router.push('/ana-ekran')} />
      <Dugme yazi="Alarm" onPress={() => router.push('/alarm')} />
      <Dugme yazi="Test modu" onPress={() => router.push('/test-modu')} />
      <Dugme yazi="Yönetici" onPress={() => router.push('/yonetici')} />
    </Ekran>
  );
}
