import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';
import { PASSWORD_RULES_TEXT, validatePassword } from '@/lib/passwordPolicy';
import { hydrateSessionFromUrl, parseAuthCallbackParams } from '@/lib/authRedirect';

const getRecoveryErrorMessage = (value: unknown) => {
  if (value instanceof Error) {
    return value.message;
  }

  return 'El enlace no es valido o ya vencio.';
};

export default function UpdatePasswordScreen() {
  const router = useRouter();
  const url = Linking.useURL();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loadingSession, setLoadingSession] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const prepareRecovery = async () => {
      if (!url) {
        if (isMounted) {
          setLoadingSession(false);
          setError('Abre esta pantalla desde el enlace del correo de recuperacion.');
        }
        return;
      }

      try {
        const { type, session } = await hydrateSessionFromUrl(url);
        const params = parseAuthCallbackParams(url);
        const isRecoveryLink =
          type === 'recovery' || params.type === 'recovery';

        if (!isMounted) {
          return;
        }

        if (!isRecoveryLink || !session) {
          setError('El enlace de recuperacion no es valido o ya expiro.');
          setReady(false);
          return;
        }

        setReady(true);
        setError('');
      } catch (sessionError) {
        if (!isMounted) {
          return;
        }

        setReady(false);
        setError(getRecoveryErrorMessage(sessionError));
      } finally {
        if (isMounted) {
          setLoadingSession(false);
        }
      }
    };

    void prepareRecovery();

    return () => {
      isMounted = false;
    };
  }, [url]);

  const handleUpdatePassword = async () => {
    const trimmedPassword = password.trim();

    if (!trimmedPassword || !confirmPassword.trim()) {
      setError('Completa ambos campos.');
      return;
    }

    const passwordError = validatePassword(trimmedPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (trimmedPassword !== confirmPassword.trim()) {
      setError('Las contrasenas no coinciden.');
      return;
    }

    setSaving(true);
    setError('');

    const { error: updateError } = await supabase.auth.updateUser({
      password: trimmedPassword,
    });

    setSaving(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    Alert.alert(
      'Contrasena actualizada',
      'Tu contrasena ya fue cambiada. Ahora entra de nuevo con la nueva clave.',
      [
        {
          text: 'Ir al login',
          onPress: async () => {
            await supabase.auth.signOut();
            router.replace('/login');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Recuperar contrasena</Text>
        <Text style={styles.subtitle}>
          Abriste el enlace de recuperacion. Ahora crea tu nueva contrasena.
        </Text>

        {loadingSession ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Validando enlace...</Text>
          </View>
        ) : (
          <View style={styles.card}>
            {ready ? (
              <>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Nueva contrasena"
                  placeholderTextColor="#9ca3af"
                  secureTextEntry
                />
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Confirmar contrasena"
                  placeholderTextColor="#9ca3af"
                  secureTextEntry
                />
                <Text style={styles.passwordHint}>{PASSWORD_RULES_TEXT}</Text>

                {error ?<Text style={styles.error}>{error}</Text> : null}

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleUpdatePassword}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Guardar nueva contrasena
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.error}>
                  {error || 'No se pudo validar el enlace de recuperacion.'}
                </Text>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => router.replace('/login')}
                >
                  <Text style={styles.secondaryButtonText}>Volver al login</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  passwordHint: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 16,
    color: '#6b7280',
    lineHeight: 24,
  },
  loadingState: {
    marginTop: 24,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#6b7280',
  },
  card: {
    marginTop: 24,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 18,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
    marginBottom: 14,
  },
  error: {
    color: '#dc2626',
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    marginTop: 16,
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    marginTop: 16,
    backgroundColor: '#e5e7eb',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '700',
  },
});
