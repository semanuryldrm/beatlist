import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { AppState, Image, StyleSheet, View } from 'react-native';
import { YERLER, yerSirasi } from '../src/alarmYerleri';
import { medya } from '../src/medya';
import { sahneSaatiKur } from '../src/sahneSaati';

/**
 * Alarm ekranının arkasında dönen 3B sahneler. Video açılmazsa ya da yarıda durursa
 * aynı yerlerin resimleri aynı sırayla döner, ekran boş kalmaz.
 */
export function DonenSahne({ sira, onSiraDegisti, onOynatmaDegisti }) {
  const [videoAkiyor, setVideoAkiyor] = useState(false);
  const [kaynak] = useState(() => medya('alarmVideosu'));
  const video = useVideoPlayer(kaynak, (v) => {
    v.loop = true;
    // Video sessizdir ve alarm sesini kesmez
    v.muted = true;
    v.audioMixingMode = 'mixWithOthers';
  });

  useEffect(() => {
    const oku = sahneSaatiKur();
    const zamanlayici = setInterval(() => {
      const durum = oku({ videoSaniyesi: video.currentTime, hata: video.status === 'error' });
      onSiraDegisti(yerSirasi(durum.saniye));
      // Akmayan video gizlenir, yoksa eski görüntüsü resmin üstünde kalır ve yazıyla uyuşmaz
      setVideoAkiyor(durum.videoAkiyor);
    }, 100);
    return () => clearInterval(zamanlayici);
  }, [video, onSiraDegisti]);

  useEffect(() => {
    const oynatma = video.addListener('playingChange', onOynatmaDegisti);
    // Uygulama arka plana geçince video durur, geri gelince sürsün
    const uygulama = AppState.addEventListener('change', (durum) => {
      if (durum === 'active') video.play();
    });
    video.play();
    return () => {
      oynatma.remove();
      uygulama.remove();
    };
  }, [video, onOynatmaDegisti]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={YERLER[sira].resim} style={stil.dolu} resizeMode="cover" fadeDuration={0} />
      <VideoView
        player={video}
        style={[stil.dolu, { opacity: videoAkiyor ? 1 : 0 }]}
        contentFit="cover"
        nativeControls={false}
        surfaceType="textureView"
      />
    </View>
  );
}

const stil = StyleSheet.create({
  dolu: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
