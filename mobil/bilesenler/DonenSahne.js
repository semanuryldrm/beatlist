import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { AppState, Image, StyleSheet, View } from 'react-native';
import { YERLER, yerSirasi } from '../src/alarmYerleri';

/**
 * Alarm ekranının arkasında dönen 3B sahneler. Video geç açılır ya da hiç açılmazsa
 * aynı yerlerin resimleri aynı sırayla döner, ekran boş kalmaz.
 */
export function DonenSahne({ sira, onSiraDegisti, onOynatmaDegisti }) {
  const [videoAkiyor, setVideoAkiyor] = useState(false);
  const video = useVideoPlayer(require('../assets/alarm/sahneler.mp4'), (v) => {
    v.loop = true;
    // Video sessizdir ve alarm sesini kesmez
    v.muted = true;
    v.audioMixingMode = 'mixWithOthers';
  });

  useEffect(() => {
    const baslangic = Date.now();
    const zamanlayici = setInterval(() => {
      const saniye = video.playing ? video.currentTime : (Date.now() - baslangic) / 1000;
      onSiraDegisti(yerSirasi(saniye));
      // Görüntü akmaya başlamadan video gösterilmez, yoksa resmin üstünde siyah kalabilir
      if (video.playing && video.currentTime > 0.1) setVideoAkiyor(true);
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
