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
  ImageSourcePropType,
  Alert,
  Platform,
  StatusBar,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Rutina, Ejercicio } from '@/types/database.types';
import { ArrowLeft, Check } from 'lucide-react-native';

const LOCAL_EXERCISE_IMAGES: Record<string, ImageSourcePropType> = {
  'assets/images/Rutina A usuario1/Press de pecho en máquina.png': require('../../assets/images/Rutina A usuario1/Press de pecho en máquina.png'),
  'assets/images/Rutina A usuario1/Pec Fly (Mariposa).png': require('../../assets/images/Rutina A usuario1/Pec Fly (Mariposa).png'),
  'assets/images/Rutina A usuario1/Press de hombros en máquina.png': require('../../assets/images/Rutina A usuario1/Press de hombros en máquina.png'),
  'assets/images/Rutina A usuario1/Elevaciones laterales en máquina.png': require('../../assets/images/Rutina A usuario1/Elevaciones laterales en máquina.png'),
  'assets/images/Rutina A usuario1/Tríceps en polea.png': require('../../assets/images/Rutina A usuario1/Tríceps en polea.png'),
  'assets/images/Rutina A usuario1/Crunch abdominal en máquina.png': require('../../assets/images/Rutina A usuario1/Crunch abdominal en máquina.png'),
  'assets/images/Rutina B usuario1/Crunch abdominal en máquina.png': require('../../assets/images/Rutina B usuario1/Crunch abdominal en máquina.png'),
  'assets/images/Rutina B usuario1/Curl de bíceps en máquina.png': require('../../assets/images/Rutina B usuario1/Curl de bíceps en máquina.png'),
  'assets/images/Rutina B usuario1/Curl martillo en polea.png': require('../../assets/images/Rutina B usuario1/Curl martillo en polea.png'),
  'assets/images/Rutina B usuario1/Face Pull.png': require('../../assets/images/Rutina B usuario1/Face Pull.png'),
  'assets/images/Rutina B usuario1/Jalón al pecho.png': require('../../assets/images/Rutina B usuario1/Jalón al pecho.png'),
  'assets/images/Rutina B usuario1/Remo en máquina con palanca.png': require('../../assets/images/Rutina B usuario1/Remo en máquina con palanca.png'),
  'assets/images/Rutina C usuario1/Curl femoral sentado.webp': require('../../assets/images/Rutina C usuario1/Curl femoral sentado.webp'),
  'assets/images/Rutina C usuario1/Extensión de cuádriceps.png': require('../../assets/images/Rutina C usuario1/Extensión de cuádriceps.png'),
  'assets/images/Rutina C usuario1/Prensa de piernas.png': require('../../assets/images/Rutina C usuario1/Prensa de piernas.png'),
  'assets/images/Rutina C usuario1/Press de hombros en máquina.png': require('../../assets/images/Rutina C usuario1/Press de hombros en máquina.png'),
  'assets/images/Rutina C usuario1/Remo al menton en polea.png': require('../../assets/images/Rutina C usuario1/Remo al menton en polea.png'),
  'assets/images/Rutina C usuario1/Remo en máquina con palanca.png': require('../../assets/images/Rutina C usuario1/Remo al menton en polea.png'),
  'assets/images/Rutina A usuario2/Press de Banca (Mancuerna o Barra).png': require('../../assets/images/Rutina A usuario2/Press de Banca (Mancuerna o Barra).png'),
  'assets/images/Rutina A usuario2/Remo en Máquina o Polea Baja.png': require('../../assets/images/Rutina A usuario2/Remo en Máquina o Polea Baja.png'),
  'assets/images/Rutina A usuario2/Press Militar (Mancuerna o Máquina).png': require('../../assets/images/Rutina A usuario2/Press Militar (Mancuerna o Máquina).png'),
  'assets/images/Rutina A usuario2/Aperturas en Peck Deck (Máquina).png': require('../../assets/images/Rutina A usuario2/Aperturas en Peck Deck (Máquina).png'),
  'assets/images/Rutina A usuario2/Tríceps en Polea Alta.png': require('../../assets/images/Rutina A usuario2/Tríceps en Polea Alta.png'),
  'assets/images/Rutina B usuario2/Prensa de Piernas 45.png': require('../../assets/images/Rutina B usuario2/Prensa de Piernas 45.png'),
  'assets/images/Rutina B usuario2/Extensión de cuádriceps.png': require('../../assets/images/Rutina B usuario2/Extensión de cuádriceps.png'),
  'assets/images/Rutina B usuario2/Curl femoral sentado.webp': require('../../assets/images/Rutina B usuario2/Curl femoral sentado.webp'),
  'assets/images/Rutina B usuario2/Puntillas en Máquina o Prensa.png': require('../../assets/images/Rutina B usuario2/Puntillas en Máquina o Prensa.png'),
  'assets/images/Rutina B usuario2/Abdominales Crunch en polea.png': require('../../assets/images/Rutina B usuario2/Abdominales Crunch en polea.png'),
  'assets/images/Rutina C usuario2/Jalón al pecho.png': require('../../assets/images/Rutina C usuario2/Jalón al pecho.png'),
  'assets/images/Rutina C usuario2/Press de Banca (Mancuerna o Barra).png': require('../../assets/images/Rutina C usuario2/Press de Banca (Mancuerna o Barra).png'),
  'assets/images/Rutina C usuario2/Press Superior (Mancuerna o Máquina).png': require('../../assets/images/Rutina C usuario2/Press Superior (Mancuerna o Máquina).png'),
  'assets/images/Rutina C usuario2/Remo a una mano con mancuerna.png': require('../../assets/images/Rutina C usuario2/Remo a una mano con mancuerna.png'),
  'assets/images/Rutina C usuario2/Elevaciones Laterales (Mancuernas).png': require('../../assets/images/Rutina C usuario2/Elevaciones Laterales (Mancuernas).png'),
  'assets/images/Rutina C usuario2/Curl de Bíceps (Barra Z o Mancuerna).png': require('../../assets/images/Rutina C usuario2/Curl de Bíceps (Barra Z o Mancuerna).png'),
  'assets/images/Rutina D usuario2/Peso Muerto Rumano (Mancuerna).png': require('../../assets/images/Rutina D usuario2/Peso Muerto Rumano (Mancuerna).png'),
  'assets/images/Rutina D usuario2/Zancadas (Lunges).png': require('../../assets/images/Rutina D usuario2/Zancadas (Lunges).png'),
  'assets/images/Rutina D usuario2/Abductores en máquina.png': require('../../assets/images/Rutina D usuario2/Abductores en máquina.png'),
  'assets/images/Rutina D usuario2/Elevación de piernas colgado.png': require('../../assets/images/Rutina D usuario2/Elevación de piernas colgado.png'),
  'assets/images/Rutina D usuario2/Plancha Abdominal (Plank).png': require('../../assets/images/Rutina D usuario2/Plancha Abdominal (Plank).png'),
};

const LOCAL_EXERCISE_IMAGES_BY_NAME: Record<string, ImageSourcePropType> = {
  'Press de pecho en maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Press de pecho en máquina.png'],
  'Press de pecho en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Press de pecho en máquina.png'],
  'Pec Fly (Mariposa)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Pec Fly (Mariposa).png'],
  'Press de hombros en maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Press de hombros en máquina.png'],
  'Press de hombros en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Press de hombros en máquina.png'],
  'Elevaciones laterales en maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Elevaciones laterales en máquina.png'],
  'Elevaciones laterales en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Elevaciones laterales en máquina.png'],
  'Triceps en polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Tríceps en polea.png'],
  'Tríceps en polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Tríceps en polea.png'],
  'Crunch abdominal en maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Crunch abdominal en máquina.png'],
  'Crunch abdominal en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Crunch abdominal en máquina.png'],
  'Jalon al pecho (polea alta)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Jalón al pecho.png'],
  'Jalón al pecho': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Jalón al pecho.png'],
  'Remo en maquina con palanca': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Remo en máquina con palanca.png'],
  'Remo en máquina con palanca': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Remo en máquina con palanca.png'],
  'Face Pull (polea alta)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Face Pull.png'],
  'Face Pull': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Face Pull.png'],
  'Curl de biceps en maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Curl de bíceps en máquina.png'],
  'Curl de bíceps en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Curl de bíceps en máquina.png'],
  'Curl martillo en polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Curl martillo en polea.png'],
  'Prensa de piernas': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Prensa de piernas.png'],
  'Extension de cuadriceps': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Extensión de cuádriceps.png'],
  'Extensión de cuádriceps': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Extensión de cuádriceps.png'],
  'Curl femoral sentado': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Curl femoral sentado.webp'],
  'Remo al menton en polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Remo al menton en polea.png'],
  'Remo al mentón en polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Remo al menton en polea.png'],
  'Press de Banca (Mancuerna o Barra)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Press de Banca (Mancuerna o Barra).png'],
  'Remo en Máquina o Polea Baja': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Remo en Máquina o Polea Baja.png'],
  'Press Militar (Mancuerna o Máquina)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Press Militar (Mancuerna o Máquina).png'],
  'Aperturas en Peck Deck': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Aperturas en Peck Deck (Máquina).png'],
  'Tríceps en Polea Alta': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Tríceps en Polea Alta.png'],
  'Prensa de Piernas 45': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Prensa de Piernas 45.png'],
  'Extensión de Cuádriceps': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Extensión de cuádriceps.png'],
  'Curl Femoral': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Curl femoral sentado.webp'],
  'Puntillas en Máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Puntillas en Máquina o Prensa.png'],
  'Abdominales: Crunch en Polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Abdominales Crunch en polea.png'],
  'Jalón al Pecho': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Jalón al pecho.png'],
  'Press Superior (Mancuerna o Máquina)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Press Superior (Mancuerna o Máquina).png'],
  'Remo a Una Mano con Mancuerna': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Remo a una mano con mancuerna.png'],
  'Elevaciones Laterales': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Elevaciones Laterales (Mancuernas).png'],
  'Curl de Bíceps (Barra Z o Mancuerna)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Curl de Bíceps (Barra Z o Mancuerna).png'],
  'Peso Muerto Rumano': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Peso Muerto Rumano (Mancuerna).png'],
  'Zancadas (Lunges)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Zancadas (Lunges).png'],
  'Abductores en Máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Abductores en máquina.png'],
  'Elevación de Piernas Colgado': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Elevación de piernas colgado.png'],
  'Plancha Abdominal': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Plancha Abdominal (Plank).png'],
};

const normalizeImageKey = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '');

const LOCAL_EXERCISE_IMAGES_NORMALIZED: Record<string, ImageSourcePropType> =
  Object.fromEntries(
    Object.entries({
      ...LOCAL_EXERCISE_IMAGES,
      ...LOCAL_EXERCISE_IMAGES_BY_NAME,
    }).map(([key, value]) => [normalizeImageKey(key), value])
  );

const resolveExerciseImage = (
  imagenUrl?: string | null,
  nombre?: string | null
): ImageSourcePropType | null => {
  if (imagenUrl) {
    if (/^https?:\/\//i.test(imagenUrl)) {
      return { uri: imagenUrl };
    }
    const localFromUrl = LOCAL_EXERCISE_IMAGES[imagenUrl];
    if (localFromUrl) return localFromUrl;
    const normalizedFromUrl =
      LOCAL_EXERCISE_IMAGES_NORMALIZED[normalizeImageKey(imagenUrl)];
    if (normalizedFromUrl) return normalizedFromUrl;
  }

  if (nombre) {
    const localFromName = LOCAL_EXERCISE_IMAGES_BY_NAME[nombre];
    if (localFromName) return localFromName;
    const normalizedFromName =
      LOCAL_EXERCISE_IMAGES_NORMALIZED[normalizeImageKey(nombre)];
    if (normalizedFromName) return normalizedFromName;
  }

  return null;
};

export default function RutinaDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [rutina, setRutina] = useState<Rutina | null>(null);
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [completedExercises, setCompletedExercises] = useState<Set<string>>(
    new Set()
  );
  const [exerciseWeights, setExerciseWeights] = useState<Record<string, string>>(
    {}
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

  const handleWeightChange = (ejercicioId: string, value: string) => {
    const sanitizedValue = value.replace(',', '.').replace(/[^0-9.]/g, '');
    const parts = sanitizedValue.split('.');
    const normalizedValue =
      parts.length <= 2
        ? parts[0] + (parts[1] !== undefined ? `.${parts[1].slice(0, 2)}` : '')
        : `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;

    setExerciseWeights((current) => ({
      ...current,
      [ejercicioId]: normalizedValue,
    }));
  };

  const parseWeight = (value?: string) => {
    if (!value?.trim()) {
      return null;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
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

    const { data: workout, error: workoutError } = await supabase
      .from('entrenamientos_realizados')
      .insert({
        user_id: user!.id,
        rutina_id: id as string,
        fecha: today,
        completado: true,
      })
      .select()
      .single();

    if (workoutError || !workout) {
      setSaving(false);
      Alert.alert('Error', 'No se pudo guardar el entrenamiento.', [
        { text: 'OK' },
      ]);
      return;
    }

    const completedExerciseEntries = ejercicios
      .filter((ejercicio) => completedExercises.has(ejercicio.id))
      .map((ejercicio) => ({
        entrenamiento_id: workout.id,
        ejercicio_id: ejercicio.id,
        peso_kg: parseWeight(exerciseWeights[ejercicio.id]),
      }));

    const { error: detailError } = await supabase
      .from('ejercicios_realizados')
      .insert(completedExerciseEntries);

    setSaving(false);

    if (detailError) {
      await supabase.from('entrenamientos_realizados').delete().eq('id', workout.id);
      Alert.alert('Error', 'No se pudieron guardar los pesos del entrenamiento.', [
        { text: 'OK' },
      ]);
      return;
    }

    Alert.alert(
      'Entrenamiento registrado',
      'Tu entrenamiento y los pesos usados fueron guardados exitosamente.',
      [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]
    );
  };

  const getRutinaColor = (nombre: string) => {
    switch (nombre) {
      case 'A':
        return '#3b82f6';
      case 'B':
        return '#10b981';
      case 'C':
        return '#f59e0b';
      case 'D':
        return '#8b5cf6';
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
          const imageSource = resolveExerciseImage(
            ejercicio.imagen_url,
            ejercicio.nombre
          );
          return (
            <View
              key={ejercicio.id}
              style={[
                styles.ejercicioCard,
                isCompleted && styles.ejercicioCardCompleted,
              ]}
            >
              {imageSource ? (
                <Image source={imageSource} style={styles.ejercicioImage} />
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

              <View style={styles.weightRow}>
                <Text style={styles.weightLabel}>Peso usado (kg)</Text>
                <TextInput
                  value={exerciseWeights[ejercicio.id] ?? ''}
                  onChangeText={(value) =>
                    handleWeightChange(ejercicio.id, value)
                  }
                  placeholder="Ej: 23 o 30"
                  keyboardType="decimal-pad"
                  style={styles.weightInput}
                  placeholderTextColor="#9ca3af"
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.checkbox,
                  isCompleted && styles.checkboxCompleted,
                ]}
                onPress={() => toggleExercise(ejercicio.id)}
                activeOpacity={0.8}
              >
                {isCompleted && <Check size={20} color="#fff" strokeWidth={3} />}
              </TouchableOpacity>
            </View>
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
  weightRow: {
    gap: 6,
    width: 110,
  },
  weightLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
  },
  weightInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#fff',
    minWidth: 110,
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
