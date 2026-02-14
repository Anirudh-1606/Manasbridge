import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';

export default function IndexScreen() {
  const { isAuthenticated, isLoading, onboardingComplete } = useAuth();
  const { isLoaded } = useLanguage();

  if (isLoading || !isLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#7C4DBC" />
      </View>
    );
  }

  if (!isAuthenticated || !onboardingComplete) {
    return <Redirect href="/(auth)/language-select" />;
  }

  return <Redirect href="/(tabs)" />;
}
