import { useEffect, useRef, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ConnectionState as CS } from '@manasbridge/shared';
import { VoiceMicButton } from '../../components/VoiceMicButton';
import { CrisisBanner } from '../../components/CrisisBanner';
import { ScreeningProgress } from '../../components/ScreeningProgress';
import { TranscriptBubble } from '../../components/TranscriptBubble';
import { useVoicePipeline } from '../../hooks/useVoicePipeline';
import { useScreening } from '../../hooks/useScreening';
import { useTranslation } from '../../hooks/useTranslation';
import { useLanguage } from '../../hooks/useLanguage';

const SYSTEM_PROMPT = `You are ManasBridge, a compassionate mental health screening assistant for rural India.
Conduct PHQ-9 and/or GAD-7 screenings through natural conversation.
Start with a warm greeting, then a brief warm-up conversation to understand the user's situation.
Based on the warm-up, decide whether to administer PHQ-9, GAD-7, or both.
Ask each question naturally, one at a time. Score each response 0-3.
If you detect any crisis indicators (suicidal ideation, self-harm), immediately stop the screening and provide crisis resources.
When complete, output results in this exact format:
###SCREENING_RESULT###{"screening_type":"PHQ9","responses":[{"question_number":1,"score":2,"raw_user_response":"...","ai_question_asked":"..."},...]}###SCREENING_RESULT###
Speak warmly and empathetically. Use simple language.`;

export default function ActiveScreeningScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { state, start, setPhase, triggerSafety, computeAndSetResult } = useScreening();
  const pipeline = useVoicePipeline();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    start();
    pipeline.connect(SYSTEM_PROMPT);
    return () => {
      pipeline.disconnect();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (pipeline.connectionState === CS.ACTIVE && state.phase === 'GREETING') {
      setPhase('WARM_UP');
      pipeline.startRecording();
    }
  }, [pipeline.connectionState, state.phase, setPhase, pipeline]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [pipeline.transcripts.length]);

  // Watch for screening result markers in transcripts
  useEffect(() => {
    const fullText = pipeline.transcripts.map((t) => t.text).join(' ');
    const markerStart = fullText.indexOf('###SCREENING_RESULT###');
    if (markerStart !== -1) {
      const jsonStart = markerStart + '###SCREENING_RESULT###'.length;
      const markerEnd = fullText.indexOf('###SCREENING_RESULT###', jsonStart);
      if (markerEnd !== -1) {
        const jsonStr = fullText.slice(jsonStart, markerEnd);
        try {
          JSON.parse(jsonStr);
          computeAndSetResult();
          pipeline.disconnect();
          router.replace('/screening/results');
        } catch {
          // JSON not valid yet, wait for more transcripts
        }
      }
    }
  }, [pipeline.transcripts, computeAndSetResult, pipeline]);

  const handleBack = useCallback(() => {
    Alert.alert('', t('screening.exit_confirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: 'Exit',
        style: 'destructive',
        onPress: () => {
          pipeline.disconnect();
          router.back();
        },
      },
    ]);
  }, [pipeline, t]);

  const handleMicPress = useCallback(() => {
    if (pipeline.isRecording) {
      pipeline.stopRecording();
    } else {
      pipeline.startRecording();
    }
  }, [pipeline]);

  const micState = pipeline.isRecording
    ? 'recording' as const
    : pipeline.connectionState === CS.ACTIVE
      ? 'idle' as const
      : pipeline.connectionState === CS.CONNECTING || pipeline.connectionState === CS.RECONNECTING
        ? 'processing' as const
        : 'disabled' as const;

  const connectionDot =
    pipeline.connectionState === CS.ACTIVE
      ? '#2EC4B6'
      : pipeline.connectionState === CS.CONNECTING || pipeline.connectionState === CS.RECONNECTING
        ? '#F4A261'
        : '#E63946';

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-3">
        <Pressable onPress={handleBack} style={{ minHeight: 48, minWidth: 48, justifyContent: 'center' }}>
          <Text className="text-body-min text-text-secondary">Back</Text>
        </Pressable>
        <View className="flex-row items-center gap-2">
          <View
            style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: connectionDot }}
          />
          <Text className="text-sm text-text-muted">
            {pipeline.connectionState === CS.ACTIVE
              ? t('screening.listening')
              : t('screening.connecting')}
          </Text>
        </View>
        <View style={{ width: 48 }} />
      </View>

      {state.safetyFlag && <CrisisBanner language={language} />}

      {state.phase === 'SCREENING_ACTIVE' && state.screeningType && (
        <ScreeningProgress
          currentQuestion={state.currentQuestion}
          totalQuestions={state.totalQuestions}
          screeningType={state.screeningType}
        />
      )}

      <ScrollView
        ref={scrollRef}
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16 }}
      >
        {pipeline.transcripts.map((transcript) => (
          <TranscriptBubble
            key={transcript.id}
            text={transcript.text}
            isUser={transcript.isUser}
          />
        ))}
      </ScrollView>

      <View className="items-center pb-6 pt-4">
        <VoiceMicButton
          state={micState}
          onPress={handleMicPress}
          size={80}
        />
      </View>
    </SafeAreaView>
  );
}
