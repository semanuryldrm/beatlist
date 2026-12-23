import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function Duzen() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="index" options={{ title: 'BeatList' }} />
        <Stack.Screen name="binaya-katil" options={{ title: 'Binaya katıl' }} />
        <Stack.Screen name="ana-ekran" options={{ title: 'Ana ekran' }} />
        <Stack.Screen name="alarm" options={{ headerShown: false }} />
        <Stack.Screen name="test-modu" options={{ title: 'Test modu' }} />
        <Stack.Screen name="yonetici" options={{ title: 'Yönetici' }} />
      </Stack>
    </>
  );
}
