import { Pressable, StyleSheet, Text } from 'react-native';
import { RENKLER } from '../src/renkler';

/** ikincil: açık renkli düğme */
export function Dugme({ yazi, onPress, ikincil = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [stil.dugme, ikincil && stil.ikincil, pressed && stil.basili]}
      onPress={onPress}
    >
      <Text style={[stil.yazi, ikincil && stil.ikincilYazi]} numberOfLines={1} adjustsFontSizeToFit>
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
  basili: { opacity: 0.7 },
  yazi: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  ikincilYazi: { fontSize: 16, color: RENKLER.yazi },
});
