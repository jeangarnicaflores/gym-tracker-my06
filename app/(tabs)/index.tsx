import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Rutina } from '@/types/database.types';
import { Dumbbell, LogOut } from 'lucide-react-native';

export default function HomeScreen() {
  const [rutinas, setRutinas] = useState<Rutina[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { signOut } = useAuth();

  useEffect(() => {
    loadRutinas();
  }, []);

  const loadRutinas = async () => {
    const { data, error } = await supabase
      .from('rutinas')
      .select('*')
      .order('orden', { ascending: true });

    if (data) {
      setRutinas(data);
    }
    setLoading(false);
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const getRutinaColor = (nombre: string) => {
    switch (nombre) {
      case 'A':
        return '#3b82f6';
      case 'B':
        return '#10b981';
      case 'C':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Dumbbell size={32} color="#3b82f6" strokeWidth={2} />
          <Text style={styles.headerTitle}>GymTracker</Text>
        </View>
        <TouchableOpacity onPress={handleSignOut} style={styles.logoutButton}>
          <LogOut size={24} color="#6b7280" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <Text style={styles.title}>Selecciona tu rutina</Text>
        <Text style={styles.subtitle}>
          Elige la rutina que quieres realizar hoy
        </Text>

        <View style={styles.rutinasContainer}>
          {rutinas.map((rutina) => (
            <TouchableOpacity
              key={rutina.id}
              style={[
                styles.rutinaCard,
                { borderLeftColor: getRutinaColor(rutina.nombre) },
              ]}
              onPress={() => router.push(`/rutina/${rutina.id}`)}
            >
              <View
                style={[
                  styles.rutinaIcon,
                  { backgroundColor: getRutinaColor(rutina.nombre) },
                ]}
              >
                <Text style={styles.rutinaIconText}>{rutina.nombre}</Text>
              </View>
              <View style={styles.rutinaInfo}>
                <Text style={styles.rutinaName}>Rutina {rutina.nombre}</Text>
                <Text style={styles.rutinaDescription}>
                  {rutina.descripcion || 'Entrenamiento completo'}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  logoutButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginTop: 24,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 8,
    marginBottom: 24,
  },
  rutinasContainer: {
    gap: 16,
    marginBottom: 24,
  },
  rutinaCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    borderLeftWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  rutinaIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rutinaIconText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  rutinaInfo: {
    flex: 1,
  },
  rutinaName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  rutinaDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
});
