import React from 'react';
import { useRouter, type Href } from 'expo-router';
import {
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Timer } from 'lucide-react-native';

type TimerEntryButtonProps = {
  tone?: 'default' | 'onColor';
  style?: StyleProp<ViewStyle>;
};

const TIMER_ROUTE = '/timer-modal' as Href;

export function TimerEntryButton({
  tone = 'default',
  style,
}: TimerEntryButtonProps) {
  const router = useRouter();
  const onColor = tone === 'onColor';

  return (
    <TouchableOpacity
      style={[
        styles.button,
        onColor ? styles.buttonOnColor : styles.buttonDefault,
        style,
      ]}
      onPress={() => router.push(TIMER_ROUTE)}
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityLabel="Abrir temporizador"
      accessibilityHint="Conserva el progreso de la rutina mientras usas el temporizador"
    >
      <Timer
        size={21}
        color={onColor ? '#fff' : '#2563eb'}
        strokeWidth={2.2}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  buttonDefault: {
    backgroundColor: '#dbeafe',
    borderColor: '#bfdbfe',
  },
  buttonOnColor: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.38)',
  },
});
