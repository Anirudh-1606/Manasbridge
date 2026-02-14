import { useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { Language } from '@manasbridge/shared';
import { useTranslation } from '../../hooks/useTranslation';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { PhoneInput } from '../../components/PhoneInput';
import { useUpdateEmergencyContact, useUpdateAshaWorker } from '../../hooks/useApi';

const LANGUAGE_LABELS: Record<Language, string> = {
  en: 'English',
  hi: 'हिन्दी',
  te: 'తెలుగు',
  ta: 'தமிழ்',
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mb-6">
      <Text className="text-sm text-text-muted mb-2 px-2 uppercase tracking-wider">
        {title}
      </Text>
      <View className="bg-card rounded-xl overflow-hidden">{children}</View>
    </View>
  );
}

function Row({
  label,
  value,
  onPress,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="flex-row items-center justify-between px-4 py-4 border-b border-border"
      style={{ minHeight: 48 }}
    >
      <Text className="text-body-min text-text-primary">{label}</Text>
      {value && <Text className="text-body-min text-text-secondary">{value}</Text>}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  const handleLogout = () => {
    Alert.alert(t('profile.logout'), '', [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.logout'),
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/');
        },
      },
    ]);
  };

  const handleDeleteData = () => {
    Alert.alert(t('profile.delete_data'), '', [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.delete_data'),
        style: 'destructive',
        onPress: () => {
          // Would call DELETE /users/me
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1 px-4 pt-6" contentContainerStyle={{ paddingBottom: 32 }}>
        <Text className="text-2xl font-bold text-text-primary mb-6 px-2">
          {t('profile.title')}
        </Text>

        <Section title={t('onboarding.profile_title')}>
          <Row label={t('onboarding.name')} value={user?.name} />
          <Row label={t('onboarding.age')} value={user?.age?.toString()} />
          <Row label={t('onboarding.gender')} value={user?.gender} />
          <Row label={t('onboarding.district')} value={user?.district} />
          <Row label={t('onboarding.state')} value={user?.state} />
        </Section>

        <Section title={t('profile.language')}>
          <Row
            label={t('profile.language')}
            value={LANGUAGE_LABELS[language]}
            onPress={() => setShowLanguagePicker(!showLanguagePicker)}
          />
          {showLanguagePicker && (
            <View className="p-3 gap-2">
              {(Object.keys(LANGUAGE_LABELS) as Language[]).map((lang) => (
                <Pressable
                  key={lang}
                  onPress={() => {
                    setLanguage(lang);
                    setShowLanguagePicker(false);
                  }}
                  className={`rounded-lg p-3 ${
                    lang === language ? 'bg-accent/20' : 'bg-background'
                  }`}
                  style={{ minHeight: 48 }}
                >
                  <Text
                    className={`text-body-min ${
                      lang === language ? 'text-accent font-semibold' : 'text-text-primary'
                    }`}
                  >
                    {LANGUAGE_LABELS[lang]}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </Section>

        <Section title={t('profile.emergency_contact')}>
          <Row
            label={t('profile.emergency_contact')}
            value={user?.emergency_contact_phone ?? '-'}
          />
        </Section>

        <Section title={t('profile.asha_worker')}>
          <Row
            label={t('profile.asha_worker')}
            value={user?.asha_worker_phone ?? '-'}
          />
        </Section>

        <View className="gap-3 mt-4">
          <Pressable
            onPress={handleDeleteData}
            className="items-center justify-center rounded-xl border py-4"
            style={{ minHeight: 48, borderColor: '#E63946' }}
          >
            <Text className="text-body-min font-semibold" style={{ color: '#E63946' }}>
              {t('profile.delete_data')}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleLogout}
            className="items-center justify-center rounded-xl border border-border py-4"
            style={{ minHeight: 48 }}
          >
            <Text className="text-body-min font-semibold text-text-secondary">
              {t('profile.logout')}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
