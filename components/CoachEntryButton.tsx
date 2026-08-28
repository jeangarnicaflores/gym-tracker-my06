import React from 'react';
import { useRouter, type Href } from 'expo-router';
import {
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Sparkles } from 'lucide-react-native';

type CoachEntryButtonProps = {
  tone?: 'default' | 'onColor';
  style?: StyleProp<ViewStyle>;
};

const COACH_ROUTE = '/coach' as Href;

export function CoachEntryButton({
  tone = 'default',
  style,
}: CoachEntryButtonProps) {
  const router = useRouter();
  const onColor = tone === 'onColor';

  return (
    <TouchableOpacity
      style={[
        styles.button,
        onColor ? styles.buttonOnColor : styles.buttonDefault,
        style,
      ]}
      onPress={() => router.push(COACH_ROUTE)}
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityLabel="Abrir Coach Myss"
      accessibilityHint="Abre el chat que analiza tu historial de entrenamiento"
    >
      <Sparkles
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
