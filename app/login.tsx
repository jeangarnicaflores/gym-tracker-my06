import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { getAuthRedirectUrl } from '@/lib/authRedirect';

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [recoveryRut, setRecoveryRut] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sendingRecovery, setSendingRecovery] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useAuth();

  const formatErrorMessage = (message?: string) => {
    if (!message) {
      return 'No se pudo iniciar sesion';
    }

    const normalizedMessage = message.toLowerCase();

    if (normalizedMessage.includes('network request failed')) {
      return 'No se pudo conectar al servidor. Revisa tu conexion e intenta nuevamente.';
    }

    if (normalizedMessage.includes('invalid login credentials')) {
      return 'Correo o contrasena incorrectos';
    }

    return message;
  };

  const handleSubmit = async () => {
    setError('');

    if (!identifier || !password) {
      setError('Ingresa tu correo y contrasena.');
      return;
    }

    setLoading(true);
    const { error: authError } = await signIn(identifier, password);
    setLoading(false);

    if (authError) {
      setError(formatErrorMessage(authError.message));
    }
  };

  const handleRecovery = async () => {
    setError('');

    if (!recoveryRut.trim() || !recoveryEmail.trim()) {
      setError('Ingresa el RUT y el correo registrado.');
      return;
    }

    setSendingRecovery(true);

    const email = recoveryEmail.trim().toLowerCase();
    const { error: recoveryError } =
      await supabase.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: getAuthRedirectUrl('/update-password'),
        }
      );

    setSendingRecovery(false);

    if (recoveryError) {
      setError(recoveryError.message);
      return;
    }

    Alert.alert(
      'Correo enviado',
      'Te enviamos un enlace temporal. Abre el correo desde el telefono para crear una nueva contrasena.'
    );
    setRecovering(false);
    setRecoveryRut('');
    setRecoveryEmail('');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Image
            source={require('../assets/images/gymtracker-logo-mayisus.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Tracker-Myss</Text>
          <Text style={styles.subtitle}>
            Registra tus entrenamientos y sigue tu progreso
          </Text>
        </View>

        <View style={styles.form}>
          {recovering ? (
            <>
              <TextInput
                style={styles.input}
                placeholder="RUT"
                placeholderTextColor="#9ca3af"
                value={recoveryRut}
                onChangeText={setRecoveryRut}
                autoCapitalize="none"
              />
              <TextInput
                style={styles.input}
                placeholder="Correo registrado"
                placeholderTextColor="#9ca3af"
                value={recoveryEmail}
                onChangeText={setRecoveryEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <TouchableOpacity
                style={styles.button}
                onPress={handleRecovery}
                disabled={sendingRecovery}
              >
                {sendingRecovery ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Enviar enlace temporal</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.linkButton}
                onPress={() => {
                  setRecovering(false);
                  setError('');
                }}
              >
                <Text style={styles.linkButtonText}>Volver al inicio</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TextInput
                style={styles.input}
                placeholder="Correo"
                placeholderTextColor="#9ca3af"
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <View style={styles.passwordField}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Contrasena"
                  placeholderTextColor="#9ca3af"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  onPress={() =>
                    setShowPassword((currentValue) => !currentValue)
                  }
                  style={styles.passwordToggle}
                >
                  <Text style={styles.passwordToggleText}>
                    {showPassword ? 'Ocultar' : 'Ver'}
                  </Text>
                </TouchableOpacity>
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <TouchableOpacity
                style={styles.button}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Iniciar sesion</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.linkButton}
                onPress={() => {
                  setRecovering(true);
                  setError('');
                }}
              >
                <Text style={styles.linkButtonText}>
                  Olvidaste la contrasena?
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 110,
    height: 110,
    marginBottom: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginTop: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  input: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 16,
    fontSize: 16,
    color: '#111827',
  },
  passwordField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 16,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  passwordToggle: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  passwordToggleText: {
    color: '#3b82f6',
    fontSize: 14,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#3b82f6',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  linkButtonText: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    color: '#ef4444',
    fontSize: 14,
    marginBottom: 8,
  },
});
