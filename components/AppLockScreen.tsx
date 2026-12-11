import React, { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Fingerprint, LogOut } from 'lucide-react-native';

type AppLockScreenProps = {
  onUnlock: () => void;
  onSignOut: () => void;
};

/** Cubre toda la app hasta que el usuario confirma su identidad. */
export function AppLockScreen({ onUnlock, onSignOut }: AppLockScreenProps) {
  // Abre el dialogo de huella apenas aparece la pantalla.
  useEffect(() => {
    onUnlock();
  }, [onUnlock]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Image
            source={require('@/assets/images/gymtracker-logo-mayisus.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Tracker-Myss está bloqueado</Text>
          <Text style={styles.subtitle}>
            Usa tu huella, rostro o el PIN del teléfono para continuar.
          </Text>

          <Pressable
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            onPress={onUnlock}
            accessibilityRole="button"
          >
            <Fingerprint size={22} color="#fff" />
            <Text style={styles.primaryText}>Desbloquear</Text>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
          onPress={onSignOut}
          accessibilityRole="button"
        >
          <LogOut size={16} color="#64748B" />
          <Text style={styles.secondaryText}>Cerrar sesión</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 28,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 24,
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 28,
    lineHeight: 20,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#2B75F6',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 14,
  },
  primaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
    marginBottom: 8,
  },
  secondaryText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.85,
  },
});
