import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AppLockProvider } from '@/context/AppLockContext';
import { ActiveWorkoutProvider } from '@/context/ActiveWorkoutContext';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const currentSegment = String(segments[0] ?? '');
    const inProtectedArea =
      currentSegment === '(tabs)' ||
      currentSegment === 'rutina' ||
      currentSegment === 'coach' ||
      currentSegment === 'timer-modal';
    const inRecoveryFlow = currentSegment === 'update-password';

    if (!user && inProtectedArea) {
      router.replace('/login');
    } else if (user && !inProtectedArea && !inRecoveryFlow) {
      router.replace('/(tabs)');
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="registro" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="rutina/[id]" />
      <Stack.Screen name="rutina/editar/[id]" />
      <Stack.Screen
        name="coach"
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="timer-modal"
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen name="update-password" />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout() {
  useFrameworkReady();

  return (
    // Necesario para los gestos de arrastre (react-native-gesture-handler).
    <GestureHandlerRootView style={styles.root}>
      <AuthProvider>
        <AppLockProvider>
          <ActiveWorkoutProvider>
            <RootLayoutNav />
            <StatusBar style="dark" />
          </ActiveWorkoutProvider>
        </AppLockProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
});
