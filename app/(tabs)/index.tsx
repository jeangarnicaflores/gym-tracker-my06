import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Image,
  Platform,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Rutina } from '@/types/database.types';
import { LogOut } from 'lucide-react-native';

const DEFAULT_RUTINAS = [
  {
    nombre: 'A',
    descripcion: 'Entrenamiento de tren superior',
    orden: 1,
  },
  {
    nombre: 'B',
    descripcion: 'Entrenamiento de tren inferior',
    orden: 2,
  },
  {
    nombre: 'C',
    descripcion: 'Entrenamiento de cuerpo completo',
    orden: 3,
  },
] as const;

const DEFAULT_EJERCICIOS = [
  {
    rutina: 'A',
    nombre: 'Press de Banca',
    imagen_url:
      'https://images.pexels.com/photos/3837757/pexels-photo-3837757.jpeg',
    series: 4,
    reps: '8-12',
    orden: 1,
  },
  {
    rutina: 'A',
    nombre: 'Remo con Barra',
    imagen_url:
      'https://images.pexels.com/photos/1552106/pexels-photo-1552106.jpeg',
    series: 4,
    reps: '8-12',
    orden: 2,
  },
  {
    rutina: 'A',
    nombre: 'Press Militar',
    imagen_url:
      'https://images.pexels.com/photos/1431282/pexels-photo-1431282.jpeg',
    series: 3,
    reps: '10-12',
    orden: 3,
  },
  {
    rutina: 'A',
    nombre: 'Curl de Biceps',
    imagen_url:
      'https://images.pexels.com/photos/3490348/pexels-photo-3490348.jpeg',
    series: 3,
    reps: '12-15',
    orden: 4,
  },
  {
    rutina: 'A',
    nombre: 'Extension de Triceps',
    imagen_url:
      'https://images.pexels.com/photos/4162449/pexels-photo-4162449.jpeg',
    series: 3,
    reps: '12-15',
    orden: 5,
  },
  {
    rutina: 'A',
    nombre: 'Elevaciones Laterales',
    imagen_url:
      'https://images.pexels.com/photos/3757376/pexels-photo-3757376.jpeg',
    series: 3,
    reps: '12-15',
    orden: 6,
  },
  {
    rutina: 'A',
    nombre: 'Encogimientos',
    imagen_url:
      'https://images.pexels.com/photos/4162487/pexels-photo-4162487.jpeg',
    series: 3,
    reps: '15-20',
    orden: 7,
  },
  {
    rutina: 'B',
    nombre: 'Sentadillas',
    imagen_url:
      'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg',
    series: 4,
    reps: '8-12',
    orden: 1,
  },
  {
    rutina: 'B',
    nombre: 'Peso Muerto',
    imagen_url:
      'https://images.pexels.com/photos/3490383/pexels-photo-3490383.jpeg',
    series: 4,
    reps: '6-10',
    orden: 2,
  },
  {
    rutina: 'B',
    nombre: 'Prensa de Piernas',
    imagen_url:
      'https://images.pexels.com/photos/4164761/pexels-photo-4164761.jpeg',
    series: 3,
    reps: '10-15',
    orden: 3,
  },
  {
    rutina: 'B',
    nombre: 'Curl Femoral',
    imagen_url:
      'https://images.pexels.com/photos/4162451/pexels-photo-4162451.jpeg',
    series: 3,
    reps: '12-15',
    orden: 4,
  },
  {
    rutina: 'B',
    nombre: 'Extension de Cuadriceps',
    imagen_url:
      'https://images.pexels.com/photos/4162485/pexels-photo-4162485.jpeg',
    series: 3,
    reps: '12-15',
    orden: 5,
  },
  {
    rutina: 'B',
    nombre: 'Elevacion de Pantorrillas',
    imagen_url:
      'https://images.pexels.com/photos/4162452/pexels-photo-4162452.jpeg',
    series: 4,
    reps: '15-20',
    orden: 6,
  },
  {
    rutina: 'C',
    nombre: 'Sentadilla con Barra',
    imagen_url:
      'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg',
    series: 3,
    reps: '10-12',
    orden: 1,
  },
  {
    rutina: 'C',
    nombre: 'Press de Banca Inclinado',
    imagen_url:
      'https://images.pexels.com/photos/3837757/pexels-photo-3837757.jpeg',
    series: 3,
    reps: '10-12',
    orden: 2,
  },
  {
    rutina: 'C',
    nombre: 'Dominadas',
    imagen_url:
      'https://images.pexels.com/photos/1552249/pexels-photo-1552249.jpeg',
    series: 3,
    reps: '8-12',
    orden: 3,
  },
  {
    rutina: 'C',
    nombre: 'Peso Muerto Rumano',
    imagen_url:
      'https://images.pexels.com/photos/3490383/pexels-photo-3490383.jpeg',
    series: 3,
    reps: '10-12',
    orden: 4,
  },
  {
    rutina: 'C',
    nombre: 'Press Arnold',
    imagen_url:
      'https://images.pexels.com/photos/1431282/pexels-photo-1431282.jpeg',
    series: 3,
    reps: '10-12',
    orden: 5,
  },
  {
    rutina: 'C',
    nombre: 'Fondos en Paralelas',
    imagen_url:
      'https://images.pexels.com/photos/4162449/pexels-photo-4162449.jpeg',
    series: 3,
    reps: '10-15',
    orden: 6,
  },
  {
    rutina: 'C',
    nombre: 'Plancha',
    imagen_url:
      'https://images.pexels.com/photos/4162487/pexels-photo-4162487.jpeg',
    series: 3,
    reps: '30-60s',
    orden: 7,
  },
] as const;

export default function HomeScreen() {
  const [rutinas, setRutinas] = useState<Rutina[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { signOut, user } = useAuth();

  useEffect(() => {
    if (user) {
      loadRutinas();
    }
  }, [user]);

  const seedRutinasIfNeeded = async (): Promise<boolean> => {
    if (!user) return false;

    const { data: existing } = await supabase
      .from('rutinas')
      .select('id')
      .eq('user_id', user.id)
      .limit(1);

    if (existing && existing.length > 0) {
      return false;
    }

    const { data: rutinasInserted, error: rutinasError } = await supabase
      .from('rutinas')
      .insert(
        DEFAULT_RUTINAS.map((rutina) => ({
          ...rutina,
          user_id: user.id,
        }))
      )
      .select('id, nombre');

    if (rutinasError || !rutinasInserted) {
      return false;
    }

    const rutinaIdByNombre = new Map(
      rutinasInserted.map((rutina) => [rutina.nombre, rutina.id])
    );

    const ejerciciosToInsert = DEFAULT_EJERCICIOS.map((ejercicio) => ({
      rutina_id: rutinaIdByNombre.get(ejercicio.rutina) ?? '',
      nombre: ejercicio.nombre,
      imagen_url: ejercicio.imagen_url,
      series: ejercicio.series,
      reps: ejercicio.reps,
      orden: ejercicio.orden,
    })).filter((ejercicio) => ejercicio.rutina_id);

    if (ejerciciosToInsert.length > 0) {
      await supabase.from('ejercicios').insert(ejerciciosToInsert);
    }

    return true;
  };

  const loadRutinas = async () => {
    if (!user) return;
    setLoading(true);

    const { data } = await supabase
      .from('rutinas')
      .select('*')
      .eq('user_id', user.id)
      .order('orden', { ascending: true });

    if (data && data.length > 0) {
      setRutinas(data);
      setLoading(false);
      return;
    }

    const seeded = await seedRutinasIfNeeded();
    if (seeded) {
      const { data: seededRutinas } = await supabase
        .from('rutinas')
        .select('*')
        .eq('user_id', user.id)
        .order('orden', { ascending: true });
      setRutinas(seededRutinas ?? []);
    } else {
      setRutinas([]);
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
          <Image
            source={require('../../assets/images/gymtracker-logo-mayisus.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <Text style={styles.headerTitle}>Tracker-Myss</Text>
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
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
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
  headerLogo: {
    width: 28,
    height: 28,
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
