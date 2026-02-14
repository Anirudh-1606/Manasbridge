import { Stack } from 'expo-router';
import { ScreeningProvider } from '../../contexts/ScreeningContext';

export default function ScreeningLayout() {
  return (
    <ScreeningProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#12081F' },
          animation: 'slide_from_bottom',
        }}
      />
    </ScreeningProvider>
  );
}
