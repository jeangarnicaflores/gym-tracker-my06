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
  ScrollView,
  Alert,
  type TextInputProps,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronLeft } from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { PASSWORD_RULES_TEXT, validatePassword } from '@/lib/passwordPolicy';

type Availability = 'idle' | 'checking' | 'available' | 'taken';

type AvailabilityResult = {
  emailTaken: boolean;
  rutTaken: boolean;
  /** El servidor limito las consultas: no informa si estan usados. */
  rateLimited: boolean;
};

// Consulta a Supabase si el correo o el RUT ya estan usados. Si la funcion
// no responde (sin conexion o migracion sin aplicar) devuelve null y el
// registro sigue: Supabase igual rechaza correos duplicados al crear la cuenta
// y la base rechaza RUT duplicados en `profiles`.
const fetchAvailability = async (params: {
  email?: string;
  rut?: string;
}): Promise<AvailabilityResult | null> => {
  const { data, error } = await supabase.rpc('check_signup_availability', {
    p_email: params.email?.trim().toLowerCase() ?? null,
    p_rut: params.rut ?? null,
  });

  if (error || !data || typeof data !== 'object') return null;
  const result = data as Partial<AvailabilityResult>;
  return {
    emailTaken: result.emailTaken === true,
    rutTaken: result.rutTaken === true,
    rateLimited: result.rateLimited === true,
  };
};

const RATE_LIMITED_MESSAGE =
  'Demasiados intentos desde esta conexión. Espera una hora e intenta otra vez.';

const EMAIL_TAKEN_MESSAGE =
  'Este correo ya tiene una cuenta. Inicia sesión o recupera tu contraseña.';
const RUT_TAKEN_MESSAGE = 'Este RUT ya está registrado en otra cuenta.';

const SEXO_OPTIONS = [
  { value: 'hombre', label: 'Hombre' },
  { value: 'mujer', label: 'Mujer' },
  { value: 'no especificado', label: 'Prefiero no decir' },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const cleanRut = (value: string) => value.replace(/[^0-9kK]/g, '').toUpperCase();

// Muestra el RUT como 12.345.678-9 mientras se escribe.
const formatRut = (value: string) => {
  const clean = cleanRut(value).slice(0, 9);
  if (clean.length <= 1) return clean;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  return `${body.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${dv}`;
};

// Valida el digito verificador con el algoritmo modulo 11.
const isValidRut = (value: string) => {
  const clean = cleanRut(value);
  if (clean.length < 2) return false;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  if (!/^\d+$/.test(body)) return false;

  let sum = 0;
  let multiplier = 2;
  for (let i = body.length - 1; i >= 0; i -= 1) {
    sum += Number(body[i]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const expected = 11 - (sum % 11);
  const expectedDv =
    expected === 11 ? '0' : expected === 10 ? 'K' : String(expected);
  return dv === expectedDv;
};

const parseOptionalNumber = (value: string) => {
  const trimmed = value.trim().replace(',', '.');
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : NaN;
};

const formatSignUpError = (message?: string) => {
  if (!message) return 'No se pudo crear la cuenta.';

  const normalized = message.toLowerCase();
  if (normalized.includes('network request failed')) {
    return 'No se pudo conectar al servidor. Revisa tu conexión e intenta nuevamente.';
  }
  if (normalized.includes('already registered') || normalized.includes('already been registered')) {
    return 'Ese correo ya tiene una cuenta. Inicia sesión o recupera tu contraseña.';
  }
  if (normalized.includes('password')) {
    return `La contraseña no cumple los requisitos. ${PASSWORD_RULES_TEXT}`;
  }
  if (normalized.includes('signups not allowed') || normalized.includes('signup is disabled')) {
    return 'El registro de cuentas está desactivado por ahora.';
  }
  if (normalized.includes('rate limit')) {
    return 'Demasiados intentos. Espera unos minutos e intenta otra vez.';
  }
  return message;
};

export default function RegistroScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signUp } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [rut, setRut] = useState('');
  const [edad, setEdad] = useState('');
  const [sexo, setSexo] = useState<string | null>(null);
  const [sexoOpen, setSexoOpen] = useState(false);
  const [peso, setPeso] = useState('');
  const [altura, setAltura] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailStatus, setEmailStatus] = useState<Availability>('idle');
  const [rutStatus, setRutStatus] = useState<Availability>('idle');

  const checkEmail = async () => {
    if (!EMAIL_PATTERN.test(email.trim())) return;
    setEmailStatus('checking');
    const result = await fetchAvailability({ email });
    // Si el usuario siguio escribiendo, el estado ya volvio a 'idle' y esta
    // respuesta se descarta.
    setEmailStatus((current) =>
      current !== 'checking'
        ? current
        : !result || result.rateLimited
          ? 'idle'
          : result.emailTaken
            ? 'taken'
            : 'available'
    );
  };

  const checkRut = async () => {
    if (!isValidRut(rut)) return;
    setRutStatus('checking');
    const result = await fetchAvailability({ rut: cleanRut(rut) });
    setRutStatus((current) =>
      current !== 'checking'
        ? current
        : !result || result.rateLimited
          ? 'idle'
          : result.rutTaken
            ? 'taken'
            : 'available'
    );
  };

  const goToLogin = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/login');
    }
  };

  const validate = () => {
    if (!EMAIL_PATTERN.test(email.trim())) return 'Ingresa un correo válido.';
    const passwordError = validatePassword(password);
    if (passwordError) return passwordError;
    if (password !== confirmPassword) return 'Las contraseñas no coinciden.';
    if (!nombre.trim()) return 'Ingresa tu nombre completo.';
    if (!isValidRut(rut)) return 'El RUT no es válido. Revisa el dígito verificador.';

    const edadValue = parseOptionalNumber(edad);
    if (edadValue !== null && (!Number.isInteger(edadValue) || edadValue < 10 || edadValue > 100)) {
      return 'La edad debe ser un número entre 10 y 100.';
    }
    const pesoValue = parseOptionalNumber(peso);
    if (pesoValue !== null && (Number.isNaN(pesoValue) || pesoValue < 20 || pesoValue > 400)) {
      return 'El peso debe estar entre 20 y 400 kg.';
    }
    const alturaValue = parseOptionalNumber(altura);
    if (alturaValue !== null && (Number.isNaN(alturaValue) || alturaValue < 80 || alturaValue > 250)) {
      return 'La altura debe estar entre 80 y 250 cm.';
    }
    return null;
  };

  const handleSubmit = async () => {
    setError('');
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    const availability = await fetchAvailability({
      email,
      rut: cleanRut(rut),
    });
    if (availability?.rateLimited) {
      setLoading(false);
      setError(RATE_LIMITED_MESSAGE);
      return;
    }
    if (availability?.emailTaken || availability?.rutTaken) {
      setLoading(false);
      if (availability.emailTaken) setEmailStatus('taken');
      if (availability.rutTaken) setRutStatus('taken');
      setError(availability.emailTaken ? EMAIL_TAKEN_MESSAGE : RUT_TAKEN_MESSAGE);
      return;
    }

    const alturaValue = parseOptionalNumber(altura);
    const { error: signUpError, needsConfirmation } = await signUp({
      email,
      password,
      nombre,
      rut: cleanRut(rut),
      edad: parseOptionalNumber(edad),
      sexo,
      peso_kg: parseOptionalNumber(peso),
      altura_cm: alturaValue === null ? null : Math.round(alturaValue),
    });
    setLoading(false);

    if (signUpError) {
      setError(formatSignUpError(signUpError.message));
      return;
    }

    if (needsConfirmation) {
      Alert.alert(
        'Revisa tu correo',
        `Te enviamos un enlace a ${email.trim().toLowerCase()} para confirmar tu cuenta. Después inicia sesión.`,
        [{ text: 'Entendido', onPress: goToLogin }]
      );
    }
    // Si hay sesion, el layout raiz redirige solo a las pestañas.
  };

  const sexoLabel = SEXO_OPTIONS.find((option) => option.value === sexo)?.label;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={goToLogin}
            accessibilityRole="button"
            accessibilityLabel="Volver al inicio de sesión"
          >
            <ChevronLeft size={22} color="#111827" />
          </TouchableOpacity>
          <Image
            source={require('../assets/images/gymtracker-logo-mayisus.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <View style={styles.headerText}>
            <Text style={styles.title}>Crear cuenta</Text>
            <Text style={styles.subtitle}>
              Completa tus datos para comenzar en Tracker-Myss
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>DATOS DE ACCESO</Text>
          <Field
            placeholder="Correo"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setEmailStatus('idle');
            }}
            onBlur={checkEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            status={emailStatus}
            takenMessage={EMAIL_TAKEN_MESSAGE}
          />
          <PasswordField
            placeholder="Contraseña"
            value={password}
            onChangeText={setPassword}
            visible={showPassword}
            onToggle={() => setShowPassword((value) => !value)}
          />
          <PasswordField
            placeholder="Confirmar contraseña"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            visible={showConfirm}
            onToggle={() => setShowConfirm((value) => !value)}
            last
          />
          <Text style={styles.passwordHint}>{PASSWORD_RULES_TEXT}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>DATOS PERSONALES</Text>
          <Field
            placeholder="Nombre completo"
            value={nombre}
            onChangeText={setNombre}
            autoCapitalize="words"
            autoComplete="name"
          />
          <Field
            placeholder="RUT (Ej: 12.345.678-9)"
            value={rut}
            onChangeText={(value) => {
              setRut(formatRut(value));
              setRutStatus('idle');
            }}
            onBlur={checkRut}
            autoCapitalize="characters"
            maxLength={12}
            status={rutStatus}
            takenMessage={RUT_TAKEN_MESSAGE}
          />

          <View style={styles.row}>
            <Field
              placeholder="Edad"
              value={edad}
              onChangeText={setEdad}
              keyboardType="number-pad"
              maxLength={3}
              containerStyle={styles.rowItem}
            />
            <View style={styles.rowItem}>
              <TouchableOpacity
                style={styles.select}
                onPress={() => setSexoOpen((value) => !value)}
                accessibilityRole="button"
                accessibilityLabel="Seleccionar sexo"
              >
                <Text style={sexoLabel ? styles.selectValue : styles.selectPlaceholder}>
                  {sexoLabel ?? 'Sexo'}
                </Text>
                <ChevronDown size={18} color="#6b7280" />
              </TouchableOpacity>
            </View>
          </View>

          {sexoOpen ? (
            <View style={styles.options}>
              {SEXO_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.option,
                    sexo === option.value && styles.optionSelected,
                  ]}
                  onPress={() => {
                    setSexo(option.value);
                    setSexoOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      sexo === option.value && styles.optionTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          <View style={[styles.row, styles.lastRow]}>
            <Field
              placeholder="Peso (kg)"
              value={peso}
              onChangeText={setPeso}
              keyboardType="decimal-pad"
              maxLength={5}
              containerStyle={styles.rowItem}
              last
            />
            <Field
              placeholder="Altura (cm)"
              value={altura}
              onChangeText={setAltura}
              keyboardType="number-pad"
              maxLength={3}
              containerStyle={styles.rowItem}
              last
            />
          </View>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Crear cuenta</Text>
          )}
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>¿Ya tienes cuenta? </Text>
          <TouchableOpacity onPress={goToLogin}>
            <Text style={styles.footerLink}>Inicia sesión</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FieldProps = TextInputProps & {
  containerStyle?: object;
  last?: boolean;
  status?: Availability;
  takenMessage?: string;
};

function Field({
  containerStyle,
  last,
  style,
  status = 'idle',
  takenMessage,
  ...props
}: FieldProps) {
  return (
    <View style={[!last && styles.fieldSpacing, containerStyle]}>
      <TextInput
        style={[styles.input, status === 'taken' && styles.inputError, style]}
        placeholderTextColor="#9ca3af"
        {...props}
      />
      {status === 'checking' ? (
        <Text style={styles.hint}>Verificando…</Text>
      ) : status === 'taken' && takenMessage ? (
        <Text style={styles.hintError}>{takenMessage}</Text>
      ) : null}
    </View>
  );
}

type PasswordFieldProps = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  last?: boolean;
};

function PasswordField({
  placeholder,
  value,
  onChangeText,
  visible,
  onToggle,
  last,
}: PasswordFieldProps) {
  return (
    <View style={[styles.passwordField, !last && styles.fieldSpacing]}>
      <TextInput
        style={styles.passwordInput}
        placeholder={placeholder}
        placeholderTextColor="#9ca3af"
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <TouchableOpacity onPress={onToggle} style={styles.passwordToggle}>
        <Text style={styles.passwordToggleText}>{visible ? 'Ocultar' : 'Ver'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  passwordHint: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 8,
  },
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  logo: {
    width: 44,
    height: 44,
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  fieldSpacing: {
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    fontSize: 16,
    color: '#111827',
  },
  inputError: {
    borderColor: '#ef4444',
  },
  hint: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 6,
  },
  hintError: {
    color: '#ef4444',
    fontSize: 13,
    marginTop: 6,
  },
  passwordField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  passwordToggle: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  passwordToggleText: {
    color: '#3b82f6',
    fontSize: 14,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  lastRow: {
    marginBottom: 0,
  },
  rowItem: {
    flex: 1,
  },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  selectPlaceholder: {
    fontSize: 16,
    color: '#9ca3af',
  },
  selectValue: {
    fontSize: 16,
    color: '#111827',
  },
  options: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 12,
  },
  option: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  optionSelected: {
    backgroundColor: '#eff6ff',
  },
  optionText: {
    fontSize: 15,
    color: '#111827',
  },
  optionTextSelected: {
    color: '#2563eb',
    fontWeight: '600',
  },
  error: {
    color: '#ef4444',
    fontSize: 14,
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#3b82f6',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 18,
  },
  footerText: {
    color: '#6b7280',
    fontSize: 14,
  },
  footerLink: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '700',
  },
});
