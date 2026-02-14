import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { Screening } from '@manasbridge/shared';
import { MoodTrendChart } from '../../components/MoodTrendChart';
import { ScreeningHistoryCard } from '../../components/ScreeningHistoryCard';
import { useTranslation } from '../../hooks/useTranslation';
import { useLanguage } from '../../hooks/useLanguage';
import { useScreeningHistory } from '../../hooks/useApi';

export default function HistoryScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { data: screenings, isLoading } = useScreeningHistory();

  const renderItem = ({ item }: { item: Screening }) => (
    <ScreeningHistoryCard
      screening={item}
      language={language}
      onPress={() => {
        // Would navigate to detail view
      }}
    />
  );

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#7C4DBC" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList
        data={screenings}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 32, paddingTop: 16 }}
        ListHeaderComponent={
          <View>
            <Text className="text-2xl font-bold text-text-primary mb-4 px-6">
              {t('history.title')}
            </Text>
            {screenings && screenings.length > 0 && (
              <>
                <Text className="text-sm text-text-muted mb-2 px-6">
                  {t('history.mood_trend')}
                </Text>
                <MoodTrendChart screenings={screenings} language={language} />
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-16 px-6">
            <Text className="text-body-min text-text-secondary text-center">
              {t('history.empty')}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
