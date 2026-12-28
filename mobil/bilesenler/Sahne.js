import { useIsFocused } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { memo, useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { sessizAyariniKoru } from '../src/sesAyari';

// Gökyüzünün üst ve alt rengi
const GOKYUZU = {
  sabit: ['#BFE0FA', '#DDF0FD'],
  hareketli: ['#FFEFB8', '#FFF8DF'],
  sarsinti: ['#FFC98A', '#FFE6C4'],
};
const GORSEL_ORANI = 390 / 700;
// Videonun ilk 3 saniyesinde sokaktakiler koşarak uzaklaşır, sonrası boş sokakta tekrar eder
const TEKRAR_BASI = 3;

/**
 * Ekranların üstündeki mahalle. Gökyüzü duruma göre renk değiştirir.
 * canli: sarsıntıda binanın sallandığı video da oynar (yalnızca ana ekranda).
 * alttanKes: alçak alanda binanın girişi görünsün diye resmin altından kesilecek pay.
 */
export const Sahne = memo(function Sahne({ durum = 'sabit', canli = false, alttanKes = 0 }) {
  const [ust, alt] = GOKYUZU[durum];
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: ust }]} pointerEvents="none">
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id={`gok-${durum}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={ust} />
            <Stop offset="1" stopColor={alt} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#gok-${durum})`} />
      </Svg>
      <View style={[stil.gorsel, { bottom: -alttanKes }]}>
        <Image source={require('../assets/mahalle/sakin.webp')} style={stil.dolu} fadeDuration={0} />
        {canli ? <SarsintiVideosu oynasin={durum === 'sarsinti'} /> : null}
      </View>
    </View>
  );
});

/** Video açılmazsa görünmez kalır, altındaki sakin resim turuncu gökyüzüyle durur. */
function SarsintiVideosu({ oynasin }) {
  const ondeMi = useIsFocused(); // Alarm ekranı açılınca bu video durur
  const [oynuyor, setOynuyor] = useState(false);
  const video = useVideoPlayer(require('../assets/mahalle/sarsinti.mp4'), (v) => {
    v.muted = true;
    v.audioMixingMode = 'mixWithOthers';
  });

  useEffect(() => {
    const oynatma = video.addListener('playingChange', ({ isPlaying }) => {
      if (isPlaying) setOynuyor(true);
      sessizAyariniKoru();
    });
    const bitis = video.addListener('playToEnd', () => {
      video.currentTime = TEKRAR_BASI;
      video.play();
    });
    return () => {
      oynatma.remove();
      bitis.remove();
    };
  }, [video]);

  useEffect(() => {
    if (oynasin && ondeMi) {
      video.play();
      return;
    }
    // Sonraki sarsıntıda beklemesin diye başa sarılı durur
    video.pause();
    video.currentTime = 0;
    setOynuyor(false);
  }, [video, oynasin, ondeMi]);

  return (
    <VideoView
      player={video}
      style={[stil.dolu, { opacity: oynasin && oynuyor ? 1 : 0 }]}
      contentFit="cover"
      nativeControls={false}
      surfaceType="textureView"
    />
  );
}

const stil = StyleSheet.create({
  gorsel: { position: 'absolute', left: 0, right: 0, aspectRatio: GORSEL_ORANI },
  dolu: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
