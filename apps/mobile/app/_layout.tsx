import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#12081F' },
          headerTintColor: '#FFFFFF',
          contentStyle: { backgroundColor: '#12081F' },
        }}
      />
    </>
  );
}
