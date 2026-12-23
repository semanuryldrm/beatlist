import { Pressable, StyleSheet, Text } from 'react-native';
import { RENKLER } from '../src/renkler';

export function Dugme({ yazi, onPress }) {
  return (
    <Pressable accessibilityRole="button" style={stil.dugme} onPress={onPress}>
      <Text style={stil.yazi}>{yazi}</Text>
    </Pressable>
  );
}

const stil = StyleSheet.create({
  dugme: { padding: 16, borderRadius: 12, backgroundColor: RENKLER.ana, alignItems: 'center' },
  yazi: { fontSize: 17, fontWeight: '600', color: '#FFFFFF' },
});
