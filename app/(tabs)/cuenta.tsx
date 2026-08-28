import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { CoachEntryButton } from '@/components/CoachEntryButton';

type CuentaData = {
  rut: string | null;
  nombre: string | null;
  edad: number | null;
  sexo: string | null;
  peso_kg: number | null;
  altura_cm: number | null;
};

export default function CuentaScreen() {
  const { user, refreshUser } = useAuth();
  const [data, setData] = useState<CuentaData | null>(null);
  const [form, setForm] = useState({
    nombre: '',
    edad: '',
    sexo: '',
    peso_kg: '',
    altura_cm: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (user) {
      void loadCuenta();
    } else {
      setLoading(false);
    }
  }, [user]);

  const normalizeRut = (value: string) =>
    value.trim().toLowerCase().replace(/\./g, '').replace(/-/g, '');

  const toFormValue = (value: number | string | null | undefined) =>
    value === null || value === undefined ? '' : String(value);

  const parseNumber = (value: string) => {
    const trimmed = value.trim().replace(',', '.');

    if (!trimmed) {
      return null;
    }

    const parsed = Number(trimmed);
    return Number.isNaN(parsed) ? null : parsed;
  };

  const getRutValue = () => {
    if (data?.rut) return normalizeRut(data.rut);
    if (user?.rut) return normalizeRut(user.rut);
    return null;
  };

  const loadCuenta = async () => {
    if (!user) {
      return;
    }

    setLoading(true);

    const { data: row } = await supabase
      .from('profiles')
      .select('rut, nombre, edad, sexo, peso_kg, altura_cm')
      .eq('user_id', user.id)
      .maybeSingle();

    const nextData: CuentaData = {
      rut: row?.rut ?? user.rut ?? null,
      nombre: row?.nombre ?? user.nombre ?? null,
      edad: row?.edad ?? user.edad ?? null,
      sexo: row?.sexo ?? user.sexo ?? null,
      peso_kg: row?.peso_kg ?? user.peso_kg ?? null,
      altura_cm: row?.altura_cm ?? user.altura_cm ?? null,
    };

    setData(nextData);
    setForm({
      nombre: toFormValue(nextData.nombre),
      edad: toFormValue(nextData.edad),
      sexo: toFormValue(nextData.sexo),
      peso_kg: toFormValue(nextData.peso_kg),
      altura_cm: toFormValue(nextData.altura_cm),
    });

    setLoading(false);
  };

  const handleSave = async () => {
    if (!user) {
      return;
    }

    const rutValue = getRutValue();
    const email =
      user.email ?? (rutValue ? `${normalizeRut(rutValue)}@gym.local` : null);

    if (!email || !rutValue) {
      Alert.alert('Error', 'Faltan datos del usuario para guardar.');
      return;
    }

    setSaving(true);

    const payload = {
      user_id: user.id,
      email,
      rut: rutValue,
      nombre: form.nombre.trim() || null,
      edad: parseNumber(form.edad),
      sexo: form.sexo.trim() || null,
      peso_kg: parseNumber(form.peso_kg),
      altura_cm: parseNumber(form.altura_cm),
    };

    const { error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'user_id' });

    setSaving(false);

    if (error) {
      Alert.alert('Error', 'No se pudo guardar la informacion.');
      return;
    }

    setData({
      rut: payload.rut,
      nombre: payload.nombre,
      edad: payload.edad,
      sexo: payload.sexo,
      peso_kg: payload.peso_kg,
      altura_cm: payload.altura_cm,
    });
    setEditing(false);
    await refreshUser();
  };

  const handleCancel = () => {
    if (!data) {
      return;
    }

    setForm({
      nombre: toFormValue(data.nombre),
      edad: toFormValue(data.edad),
      sexo: toFormValue(data.sexo),
      peso_kg: toFormValue(data.peso_kg),
      altura_cm: toFormValue(data.altura_cm),
    });
    setEditing(false);
  };

  const formatSexo = (sexo: string | null) => {
    if (!sexo) return 'No especificado';

    const value = sexo.toLowerCase();
    if (value === 'hombre') return 'Hombre';
    if (value === 'mujer') return 'Mujer';
    if (value === 'no especificado') return 'No especificado';
    return sexo;
  };

  const formatPeso = (peso: number | null) => {
    if (peso === null || peso === undefined) return '-';
    return `${String(peso).replace('.', ',')} kg`;
  };

  const formatAltura = (altura: number | null) => {
    if (altura === null || altura === undefined) return '-';
    return `${altura} cm`;
  };

  const formatEdad = (edad: number | null) => {
    if (edad === null || edad === undefined) return '-';
    return String(edad);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  const info = data ?? user;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Mi cuenta</Text>
          <Text style={styles.headerSubtitle}>Datos personales</Text>
        </View>
        <View style={styles.headerActions}>
          {editing ? (
            <>
              <TouchableOpacity
                style={[styles.actionButton, styles.cancelButton]}
                onPress={handleCancel}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.saveButton]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Guardar</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.actionButton, styles.editButton]}
              onPress={() => setEditing(true)}
            >
              <Text style={styles.editButtonText}>Editar</Text>
            </TouchableOpacity>
          )}
          <CoachEntryButton />
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.card}>
          <InputRow
            label="Nombre"
            value={editing ? form.nombre : info?.nombre ?? ''}
            placeholder="Tu nombre"
            onChangeText={(value) =>
              setForm((prev) => ({ ...prev, nombre: value }))
            }
            editable={editing}
          />
          <InputRow
            label="RUT"
            value={info?.rut ?? '-'}
            placeholder="RUT"
            editable={false}
          />
          <InputRow
            label="Edad"
            value={editing ? form.edad : formatEdad(info?.edad ?? null)}
            placeholder="Edad"
            onChangeText={(value) =>
              setForm((prev) => ({ ...prev, edad: value }))
            }
            editable={editing}
            keyboardType="numeric"
          />
          <InputRow
            label="Sexo"
            value={editing ? form.sexo : formatSexo(info?.sexo ?? null)}
            placeholder="Hombre / Mujer / No especificado"
            onChangeText={(value) =>
              setForm((prev) => ({ ...prev, sexo: value }))
            }
            editable={editing}
          />
          <InputRow
            label="Peso"
            value={editing ? form.peso_kg : formatPeso(info?.peso_kg ?? null)}
            placeholder="Peso en kg"
            onChangeText={(value) =>
              setForm((prev) => ({ ...prev, peso_kg: value }))
            }
            editable={editing}
            keyboardType="numeric"
          />
          <InputRow
            label="Altura"
            value={
              editing ? form.altura_cm : formatAltura(info?.altura_cm ?? null)
            }
            placeholder="Altura en cm"
            onChangeText={(value) =>
              setForm((prev) => ({ ...prev, altura_cm: value }))
            }
            editable={editing}
            keyboardType="numeric"
          />
        </View>

        <Text style={styles.note}>
          Pronto podras llevar un seguimiento mas detallado de tu progreso.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function InputRow({
  label,
  value,
  placeholder,
  onChangeText,
  editable,
  keyboardType,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChangeText?: (value: string) => void;
  editable: boolean;
  keyboardType?: 'default' | 'numeric';
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {editable ? (
        <TextInput
          style={[styles.input, !editable && styles.inputDisabled]}
          value={value}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          onChangeText={onChangeText}
          editable={editable}
          keyboardType={keyboardType}
        />
      ) : (
        <Text style={styles.value}>{value || '-'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  editButton: {
    backgroundColor: '#e5e7eb',
  },
  editButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#10b981',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  label: {
    fontSize: 14,
    color: '#6b7280',
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  input: {
    minWidth: 140,
    textAlign: 'right',
    color: '#111827',
    fontSize: 16,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#f9fafb',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  inputDisabled: {
    backgroundColor: '#f3f4f6',
    color: '#6b7280',
  },
  note: {
    marginTop: 16,
    marginBottom: 24,
    fontSize: 12,
    color: '#6b7280',
  },
});
