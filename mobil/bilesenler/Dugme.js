import { Pressable, StyleSheet, Text } from 'react-native';
import { RENKLER } from '../src/renkler';

/** ikincil: açık renkli düğme, kucuk: açık renkli ve satıra iki tane sığar */
export function Dugme({ yazi, onPress, ikincil = false, kucuk = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [stil.dugme, (ikincil || kucuk) && stil.ikincil, kucuk && stil.kucuk, pressed && stil.basili]}
      onPress={onPress}
    >
      <Text style={[stil.yazi, (ikincil || kucuk) && stil.ikincilYazi, kucuk && stil.kucukYazi]} numberOfLines={1} adjustsFontSizeToFit>
        {yazi}
      </Text>
    </Pressable>
  );
}

const stil = StyleSheet.create({
  dugme: {
    minHeight: 54,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: RENKLER.ana,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ikincil: { backgroundColor: RENKLER.kutu },
  kucuk: { flexGrow: 1, flexBasis: '45%', paddingHorizontal: 6 },
  basili: { opacity: 0.7 },
  yazi: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  ikincilYazi: { fontSize: 16, color: RENKLER.yazi },
  kucukYazi: { fontSize: 14 },
});
