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
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Rutina, Ejercicio } from '@/types/database.types';
import { ArrowLeft, Check } from 'lucide-react-native';

export default function RutinaDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [rutina, setRutina] = useState<Rutina | null>(null);
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [completedExercises, setCompletedExercises] = useState<Set<string>>(
    new Set()
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && id) {
      loadRutinaData();
    }
  }, [id, user]);

  const loadRutinaData = async () => {
    const { data: rutinaData } = await supabase
      .from('rutinas')
      .select('*')
      .eq('id', id)
      .eq('user_id', user!.id)
      .single();

    const { data: ejerciciosData } = await supabase
      .from('ejercicios')
      .select('*')
      .eq('rutina_id', id)
      .order('orden', { ascending: true });

    if (rutinaData) setRutina(rutinaData);
    if (ejerciciosData) setEjercicios(ejerciciosData);
    setLoading(false);
  };

  const toggleExercise = (ejercicioId: string) => {
    const newCompleted = new Set(completedExercises);
    if (newCompleted.has(ejercicioId)) {
      newCompleted.delete(ejercicioId);
    } else {
      newCompleted.add(ejercicioId);
    }
    setCompletedExercises(newCompleted);
  };

  const handleFinishWorkout = async () => {
    if (completedExercises.size === 0) {
      Alert.alert(
        'Sin ejercicios',
        'Marca al menos un ejercicio como completado antes de finalizar.',
        [{ text: 'OK' }]
      );
      return;
    }

    setSaving(true);

    const today = new Date().toISOString().split('T')[0];

    const { data: existingWorkout } = await supabase
      .from('entrenamientos_realizados')
      .select('*')
      .eq('user_id', user!.id)
      .eq('rutina_id', id)
      .eq('fecha', today)
      .maybeSingle();

    if (existingWorkout) {
      Alert.alert(
        'Ya registrado',
        'Ya has registrado esta rutina hoy.',
        [{ text: 'OK' }]
      );
      setSaving(false);
      return;
    }

    const { error } = await supabase.from('entrenamientos_realizados').insert({
      user_id: user!.id,
      rutina_id: id as string,
      fecha: today,
      completado: true,
    });

    setSaving(false);

    if (error) {
      Alert.alert('Error', 'No se pudo guardar el entrenamiento.', [
        { text: 'OK' },
      ]);
    } else {
      Alert.alert(
        'Entrenamiento registrado',
        'Tu entrenamiento ha sido guardado exitosamente.',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    }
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

  if (!rutina) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Rutina no encontrada</Text>
      </View>
    );
  }

  const allCompleted = completedExercises.size === ejercicios.length;

  return (
    <SafeAreaView style={styles.container}>
      <View
        style={[
          styles.header,
          { backgroundColor: getRutinaColor(rutina.nombre) },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Rutina {rutina.nombre}</Text>
          <Text style={styles.headerSubtitle}>
            {completedExercises.size} de {ejercicios.length} ejercicios
            completados
          </Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {ejercicios.map((ejercicio) => {
          const isCompleted = completedExercises.has(ejercicio.id);
          return (
            <TouchableOpacity
              key={ejercicio.id}
              style={[
                styles.ejercicioCard,
                isCompleted && styles.ejercicioCardCompleted,
              ]}
              onPress={() => toggleExercise(ejercicio.id)}
            >
              {ejercicio.imagen_url ? (
                <Image
                  source={{ uri: ejercicio.imagen_url }}
                  style={styles.ejercicioImage}
                />
              ) : (
                <View style={styles.ejercicioImagePlaceholder} />
              )}

              <View style={styles.ejercicioInfo}>
                <Text
                  style={[
                    styles.ejercicioName,
                    isCompleted && styles.ejercicioNameCompleted,
                  ]}
                >
                  {ejercicio.nombre}
                </Text>
                <Text style={styles.ejercicioDetails}>
                  {ejercicio.series} series × {ejercicio.reps} reps
                </Text>
              </View>

              <View
                style={[
                  styles.checkbox,
                  isCompleted && styles.checkboxCompleted,
                ]}
              >
                {isCompleted && <Check size={20} color="#fff" strokeWidth={3} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.finishButton,
            (!allCompleted || saving) && styles.finishButtonDisabled,
          ]}
          onPress={handleFinishWorkout}
          disabled={!allCompleted || saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Check size={24} color="#fff" strokeWidth={2} />
              <Text style={styles.finishButtonText}>
                {allCompleted
                  ? 'Finalizar Entrenamiento'
                  : `Completa ${ejercicios.length - completedExercises.size} ejercicio${ejercicios.length - completedExercises.size !== 1 ? 's' : ''} más`}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  backButton: {
    padding: 8,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  ejercicioCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  ejercicioCardCompleted: {
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
  },
  ejercicioImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  ejercicioImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
  },
  ejercicioInfo: {
    flex: 1,
  },
  ejercicioName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  ejercicioNameCompleted: {
    color: '#10b981',
  },
  ejercicioDetails: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#d1d5db',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxCompleted: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  footer: {
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingBottom: Platform.OS === 'android' ? 52 : 28,
  },
  finishButton: {
    backgroundColor: '#10b981',
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  finishButtonDisabled: {
    backgroundColor: '#d1d5db',
  },
  finishButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
