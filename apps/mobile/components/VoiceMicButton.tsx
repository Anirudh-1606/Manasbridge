import { Pressable, View, Text } from 'react-native';
import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';

type MicState = 'idle' | 'recording' | 'processing' | 'disabled';

interface VoiceMicButtonProps {
  state: MicState;
  onPress: () => void;
  size?: number;
  label?: string;
}

export function VoiceMicButton({
  state,
  onPress,
  size = 120,
  label,
}: VoiceMicButtonProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (state === 'recording') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [state, pulseAnim]);

  const bgColor =
    state === 'recording'
      ? '#E63946'
      : state === 'processing'
        ? '#F4A261'
        : state === 'disabled'
          ? '#2A1F3D'
          : '#7C4DBC';

  const icon = state === 'recording' ? '⏹' : state === 'processing' ? '⏳' : '🎤';

  return (
    <View className="items-center">
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <Pressable
          onPress={onPress}
          disabled={state === 'disabled' || state === 'processing'}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: bgColor,
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 48,
            minWidth: 48,
          }}
        >
          <Text style={{ fontSize: size * 0.35 }}>{icon}</Text>
        </Pressable>
      </Animated.View>
      {label && (
        <Text className="mt-3 text-body-min text-text-secondary">{label}</Text>
      )}
    </View>
  );
}
