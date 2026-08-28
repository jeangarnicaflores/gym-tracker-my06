import React from 'react';
import { useRouter } from 'expo-router';
import { TimerExperience } from '@/app/(tabs)/timer';

export default function TimerModalScreen() {
  const router = useRouter();

  return <TimerExperience onClose={() => router.back()} />;
}
