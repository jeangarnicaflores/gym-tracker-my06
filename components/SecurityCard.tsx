import React, { useState } from 'react';
import { Alert, Platform, StyleSheet, Switch, Text, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { useAppLock } from '@/context/AppLockContext';

/** Tarjeta "Seguridad" de Mi cuenta: activa el bloqueo con huella. */
export function SecurityCard() {
  const { enabled, setEnabled } = useAppLock();
  const [busy, setBusy] = useState(false);

  if (Platform.OS === 'web') return null;

  const handleToggle = async (next: boolean) => {
    setBusy(true);
    try {
      const result = await setEnabled(next);
      if (!result.ok && result.message) {
        Alert.alert('No se pudo activar', result.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <ShieldCheck size={18} color="#2B75F6" />
        <Text style={styles.title}>Seguridad</Text>
      </View>

      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Bloqueo con huella o rostro</Text>
          <Text style={styles.hint}>
            Pide tu huella, rostro o PIN al abrir la app y al volver después de
            un minuto.
          </Text>
        </View>
        <Switch
          value={enabled}
          onValueChange={(next) => void handleToggle(next)}
          disabled={busy}
          trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
          thumbColor={enabled ? '#2B75F6' : '#F1F5F9'}
          accessibilityLabel="Bloqueo con huella o rostro"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 14,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowText: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  hint: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 17,
  },
});
