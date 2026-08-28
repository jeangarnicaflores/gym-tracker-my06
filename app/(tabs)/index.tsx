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
  Modal,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Rutina } from '@/types/database.types';
import { getRoutineColor } from '@/lib/routines';
import {
  Copy,
  LogOut,
  MoreVertical,
  Pencil,
  Trash2,
  X,
} from 'lucide-react-native';
import { CoachEntryButton } from '@/components/CoachEntryButton';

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

const CUSTOM_RUTINAS_usuario1 = [
  {
    nombre: 'A',
    descripcion: 'Dia A - Pecho/Hombro/Triceps',
    orden: 1,
  },
  {
    nombre: 'B',
    descripcion: 'Dia B - Espalda/Biceps',
    orden: 2,
  },
  {
    nombre: 'C',
    descripcion: 'Dia C - Piernas',
    orden: 3,
  },
] as const;

const CUSTOM_EJERCICIOS_usuario1 = [
  {
    rutina: 'A',
    nombre: 'Press de pecho en máquina',
    imagen_url:
      'assets/images/Rutina A usuario1/Press de pecho en máquina.png',
    series: 4,
    reps: '10-12',
    orden: 1,
  },
  {
    rutina: 'A',
    nombre: 'Pec Fly (Mariposa)',
    imagen_url:
      'assets/images/Rutina A usuario1/Pec Fly (Mariposa).png',
    series: 3,
    reps: '12-15',
    orden: 2,
  },
  {
    rutina: 'A',
    nombre: 'Press de hombros en máquina',
    imagen_url:
      'assets/images/Rutina A usuario1/Press de hombros en máquina.png',
    series: 4,
    reps: '10-12',
    orden: 3,
  },
  {
    rutina: 'A',
    nombre: 'Press superior con barra',
    imagen_url:
      'assets/images/Rutina A usuario1/Press superior con barra.png',
    series: 3,
    reps: '10-12',
    orden: 4,
  },
  {
    rutina: 'A',
    nombre: 'Tríceps en polea',
    imagen_url: 'assets/images/Rutina A usuario1/Tríceps en polea.png',
    series: 3,
    reps: '12-15',
    orden: 5,
  },
  {
    rutina: 'A',
    nombre: 'Crunch en polea alta de pie',
    imagen_url:
      'assets/images/Rutina A usuario1/Crunch en polea alta de pie.png',
    series: 3,
    reps: '12-15',
    orden: 6,
  },
  {
    rutina: 'B',
    nombre: 'Jalón al pecho',
    imagen_url: 'assets/images/Rutina B usuario1/Jalón al pecho.png',
    series: 4,
    reps: '10-12',
    orden: 1,
  },
  {
    rutina: 'B',
    nombre: 'Remo en máquina con palanca',
    imagen_url:
      'assets/images/Rutina B usuario1/Remo en máquina con palanca.png',
    series: 4,
    reps: '10-12',
    orden: 2,
  },
  {
    rutina: 'B',
    nombre: 'Face Pull',
    imagen_url: 'assets/images/Rutina B usuario1/Face Pull.png',
    series: 3,
    reps: '12-15',
    orden: 3,
  },
  {
    rutina: 'B',
    nombre: 'Curl de bíceps en máquina',
    imagen_url:
      'assets/images/Rutina B usuario1/Curl de bíceps en máquina.png',
    series: 3,
    reps: '10-12',
    orden: 4,
  },
  {
    rutina: 'B',
    nombre: 'Curl martillo en polea',
    imagen_url:
      'assets/images/Rutina B usuario1/Curl martillo en polea.png',
    series: 3,
    reps: '10-12',
    orden: 5,
  },
  {
    rutina: 'B',
    nombre: 'Crunch abdominal en máquina',
    imagen_url:
      'assets/images/Rutina B usuario1/Crunch abdominal en máquina.png',
    series: 3,
    reps: '12-15',
    orden: 6,
  },
  {
    rutina: 'C',
    nombre: 'Prensa de piernas',
    imagen_url: 'assets/images/Rutina C usuario1/Prensa de piernas.png',
    series: 4,
    reps: '10-15',
    orden: 1,
  },
  {
    rutina: 'C',
    nombre: 'Extensión de cuádriceps',
    imagen_url:
      'assets/images/Rutina C usuario1/Extensión de cuádriceps.png',
    series: 3,
    reps: '12-15',
    orden: 2,
  },
  {
    rutina: 'C',
    nombre: 'Curl femoral sentado',
    imagen_url: 'assets/images/Rutina C usuario1/Curl femoral sentado.webp',
    series: 3,
    reps: '12-15',
    orden: 3,
  },
  {
    rutina: 'C',
    nombre: 'Elevación de Talones Sentado en Máquina',
    imagen_url:
      'assets/images/Rutina C usuario1/Elevación de Talones Sentado en Máquina.png',
    series: 4,
    reps: '15-20',
    orden: 4,
  },
  {
    rutina: 'C',
    nombre: 'Abductores en maquina',
    imagen_url: 'assets/images/Rutina C usuario1/Abductores en maquina.png',
    series: 3,
    reps: '12-15',
    orden: 5,
  },
] as const;

const CUSTOM_RUTINAS_usuario2 = [
  {
    nombre: 'A',
    descripcion: 'Lunes - Pecho, Espalda, Hombros, Tríceps',
    orden: 1,
  },
  {
    nombre: 'B',
    descripcion: 'Martes - Piernas y Abdomen',
    orden: 2,
  },
  {
    nombre: 'C',
    descripcion: 'Miércoles - Espalda, Pecho Superior, Hombros, Bíceps',
    orden: 3,
  },
  {
    nombre: 'D',
    descripcion: 'Jueves - Piernas y Core',
    orden: 4,
  },
] as const;

const CUSTOM_EJERCICIOS_usuario2 = [
  {
    rutina: 'A',
    nombre: 'Press de Banca (Mancuerna o Barra)',
    imagen_url:
      'assets/images/Rutina A usuario2/Press de Banca (Mancuerna o Barra).png',
    series: 3,
    reps: '8-10',
    orden: 1,
  },
  {
    rutina: 'A',
    nombre: 'Remo en Máquina o Polea Baja',
    imagen_url:
      'assets/images/Rutina A usuario2/Remo en Máquina o Polea Baja.png',
    series: 3,
    reps: '10-12',
    orden: 2,
  },
  {
    rutina: 'A',
    nombre: 'Press Militar (Mancuerna o Máquina)',
    imagen_url:
      'assets/images/Rutina A usuario2/Press Militar (Mancuerna o Máquina).png',
    series: 3,
    reps: '10',
    orden: 3,
  },
  {
    rutina: 'A',
    nombre: 'Aperturas en Peck Deck',
    imagen_url:
      'assets/images/Rutina A usuario2/Aperturas en Peck Deck (Máquina).png',
    series: 3,
    reps: '12-15',
    orden: 4,
  },
  {
    rutina: 'A',
    nombre: 'Tríceps en Polea Alta',
    imagen_url:
      'assets/images/Rutina A usuario2/Tríceps en Polea Alta.png',
    series: 3,
    reps: '12-15',
    orden: 5,
  },
  {
    rutina: 'B',
    nombre: 'Prensa de Piernas 45',
    imagen_url: 'assets/images/Rutina B usuario2/Prensa de Piernas 45.png',
    series: 3,
    reps: '10-12',
    orden: 1,
  },
  {
    rutina: 'B',
    nombre: 'Extensión de Cuádriceps',
    imagen_url:
      'assets/images/Rutina B usuario2/Extensión de cuádriceps.png',
    series: 3,
    reps: '12-15',
    orden: 2,
  },
  {
    rutina: 'B',
    nombre: 'Curl Femoral',
    imagen_url: 'assets/images/Rutina B usuario2/Curl femoral sentado.webp',
    series: 3,
    reps: '12',
    orden: 3,
  },
  {
    rutina: 'B',
    nombre: 'Puntillas en Máquina',
    imagen_url:
      'assets/images/Rutina B usuario2/Puntillas en Máquina o Prensa.png',
    series: 4,
    reps: '15',
    orden: 4,
  },
  {
    rutina: 'B',
    nombre: 'Abdominales: Crunch en Polea',
    imagen_url:
      'assets/images/Rutina B usuario2/Abdominales Crunch en polea.png',
    series: 3,
    reps: '15',
    orden: 5,
  },
  {
    rutina: 'C',
    nombre: 'Jalón al Pecho',
    imagen_url: 'assets/images/Rutina C usuario2/Jalón al pecho.png',
    series: 3,
    reps: '10-12',
    orden: 1,
  },
  {
    rutina: 'C',
    nombre: 'Press Superior (Mancuerna o Máquina)',
    imagen_url:
      'assets/images/Rutina C usuario2/Press Superior (Mancuerna o Máquina).png',
    series: 3,
    reps: '10-12',
    orden: 2,
  },
  {
    rutina: 'C',
    nombre: 'Remo a Una Mano con Mancuerna',
    imagen_url:
      'assets/images/Rutina C usuario2/Remo a una mano con mancuerna.png',
    series: 3,
    reps: '10 por lado',
    orden: 3,
  },
  {
    rutina: 'C',
    nombre: 'Elevaciones Laterales',
    imagen_url:
      'assets/images/Rutina C usuario2/Elevaciones Laterales (Mancuernas).png',
    series: 4,
    reps: '15',
    orden: 4,
  },
  {
    rutina: 'C',
    nombre: 'Curl de Bíceps (Barra Z o Mancuerna)',
    imagen_url:
      'assets/images/Rutina C usuario2/Curl de Bíceps (Barra Z o Mancuerna).png',
    series: 3,
    reps: '12',
    orden: 5,
  },
  {
    rutina: 'D',
    nombre: 'Peso Muerto Rumano',
    imagen_url:
      'assets/images/Rutina D usuario2/Peso Muerto Rumano (Mancuerna).png',
    series: 3,
    reps: '10-12',
    orden: 1,
  },
  {
    rutina: 'D',
    nombre: 'Zancadas (Lunges)',
    imagen_url: 'assets/images/Rutina D usuario2/Zancadas (Lunges).png',
    series: 3,
    reps: '10 por pierna',
    orden: 2,
  },
  {
    rutina: 'D',
    nombre: 'Abductores en Máquina',
    imagen_url:
      'assets/images/Rutina D usuario2/Abductores en máquina.png',
    series: 3,
    reps: '15',
    orden: 3,
  },
  {
    rutina: 'D',
    nombre: 'Elevación de Piernas Colgado',
    imagen_url:
      'assets/images/Rutina D usuario2/Elevación de piernas colgado.png',
    series: 3,
    reps: 'Fallo',
    orden: 4,
  },
  {
    rutina: 'D',
    nombre: 'Plancha Abdominal',
    imagen_url:
      'assets/images/Rutina D usuario2/Plancha Abdominal (Plank).png',
    series: 3,
    reps: '45-60s',
    orden: 5,
  },
] as const;

export default function HomeScreen() {
  const [rutinas, setRutinas] = useState<Rutina[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionRoutine, setActionRoutine] = useState<Rutina | null>(null);
  const [routineActionLoading, setRoutineActionLoading] = useState(false);
  const router = useRouter();
  const { signOut, user } = useAuth();
  const isFocused = useIsFocused();
  const isCustomUserusuario1 = user?.rut === 'usuario1';
  const isCustomUserusuario2 = user?.rut === 'usuario2';

  useEffect(() => {
    if (user && isFocused) {
      void loadRutinas();
    }
  }, [isFocused, user]);

  type SeedRutina = {
    nombre: string;
    descripcion: string;
    orden: number;
  };

  type SeedEjercicio = {
    rutina: string;
    nombre: string;
    imagen_url: string;
    series: number;
    reps: string;
    orden: number;
  };

  type ExistingEjercicio = {
    id: string;
    rutina_id: string;
    nombre: string;
    orden: number;
    archived_at: string | null;
  };

  type ExercisePayload = {
    rutina_id: string;
    nombre: string;
    imagen_url: string;
    series: number;
    reps: string;
    orden: number;
    archived_at?: null;
  };

  const getExerciseArchiveCapability = async (): Promise<boolean | null> => {
    const { error } = await supabase
      .from('ejercicios')
      .select('id, archived_at')
      .limit(1);

    if (!error) {
      return true;
    }

    const missingArchiveColumn =
      (error.code === '42703' || error.code === 'PGRST204') &&
      error.message.toLowerCase().includes('archived_at');

    return missingArchiveColumn ? false : null;
  };

  const upsertRutinasAndEjercicios = async (
    rutinasSeed: readonly SeedRutina[],
    ejerciciosSeed: readonly SeedEjercicio[]
  ): Promise<boolean> => {
    if (!user) return false;

    const { data: rutinasUpserted, error: rutinasError } = await supabase
      .from('rutinas')
      .upsert(
        rutinasSeed.map((rutina) => ({
          ...rutina,
          user_id: user.id,
        })),
        { onConflict: 'user_id,nombre' }
      )
      .select('id, nombre');

    if (rutinasError || !rutinasUpserted) {
      return false;
    }

    const rutinaIdByNombre = new Map(
      rutinasUpserted.map((rutina) => [rutina.nombre, rutina.id])
    );

    const supportsExerciseArchiving = await getExerciseArchiveCapability();

    if (supportsExerciseArchiving === null) {
      return false;
    }

    const rutinaIds = rutinasUpserted.map((rutina) => rutina.id);
    const { data: currentExerciseRows, error: currentExercisesError } =
      rutinaIds.length > 0
        ? await supabase
            .from('ejercicios')
            .select('*')
            .in('rutina_id', rutinaIds)
        : { data: [], error: null };

    if (currentExercisesError) {
      return false;
    }

    const currentExercises = (
      (currentExerciseRows as ExistingEjercicio[] | null) ?? []
    ).map((exercise) => ({
      ...exercise,
      archived_at: supportsExerciseArchiving
        ? exercise.archived_at ?? null
        : null,
    }));
    const usedExerciseIds = new Set<string>();
    const exercisesToInsert: ExercisePayload[] = [];
    const updateResults = await Promise.all(
      ejerciciosSeed.map(async (ejercicio) => {
        const rutinaId = rutinaIdByNombre.get(ejercicio.rutina);

        if (!rutinaId) {
          return { error: null };
        }

        const matchesExerciseIdentity = (currentExercise: ExistingEjercicio) =>
          currentExercise.rutina_id === rutinaId &&
          !usedExerciseIds.has(currentExercise.id) &&
          currentExercise.nombre === ejercicio.nombre;
        const existingExercise =
          currentExercises.find(
            (currentExercise) =>
              currentExercise.archived_at === null &&
              matchesExerciseIdentity(currentExercise)
          ) ?? currentExercises.find(matchesExerciseIdentity);

        const exercisePayload: ExercisePayload = {
          rutina_id: rutinaId,
          nombre: ejercicio.nombre,
          imagen_url: ejercicio.imagen_url,
          series: ejercicio.series,
          reps: ejercicio.reps,
          orden: ejercicio.orden,
        };

        if (supportsExerciseArchiving) {
          exercisePayload.archived_at = null;
        }

        if (!existingExercise) {
          exercisesToInsert.push(exercisePayload);
          return { error: null };
        }

        usedExerciseIds.add(existingExercise.id);

        return supabase
          .from('ejercicios')
          .update(exercisePayload)
          .eq('id', existingExercise.id);
      })
    );

    if (updateResults.some((result) => result.error)) {
      return false;
    }

    if (exercisesToInsert.length > 0) {
      const { error: insertExercisesError } = await supabase
        .from('ejercicios')
        .insert(exercisesToInsert);

      if (insertExercisesError) {
        return false;
      }
    }

    const staleExerciseIds = currentExercises
      .filter(
        (currentExercise) =>
          currentExercise.archived_at === null &&
          !usedExerciseIds.has(currentExercise.id)
      )
      .map((currentExercise) => currentExercise.id);

    if (supportsExerciseArchiving && staleExerciseIds.length > 0) {
      const { error: archiveExercisesError } = await supabase
        .from('ejercicios')
        .update({ archived_at: new Date().toISOString() })
        .in('id', staleExerciseIds);

      if (archiveExercisesError) {
        return false;
      }
    }

    return true;
  };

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

    const rutinasSeed = isCustomUserusuario2
      ? CUSTOM_RUTINAS_usuario2
      : isCustomUserusuario1
        ? CUSTOM_RUTINAS_usuario1
        : DEFAULT_RUTINAS;
    const ejerciciosSeed = isCustomUserusuario2
      ? CUSTOM_EJERCICIOS_usuario2
      : isCustomUserusuario1
        ? CUSTOM_EJERCICIOS_usuario1
        : DEFAULT_EJERCICIOS;

    return upsertRutinasAndEjercicios(rutinasSeed, ejerciciosSeed);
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
      const expectedRoutineSeeds = isCustomUserusuario2
        ? CUSTOM_RUTINAS_usuario2
        : isCustomUserusuario1
          ? CUSTOM_RUTINAS_usuario1
          : DEFAULT_RUTINAS;
      const expectedExerciseSeeds = isCustomUserusuario2
        ? CUSTOM_EJERCICIOS_usuario2
        : isCustomUserusuario1
          ? CUSTOM_EJERCICIOS_usuario1
          : DEFAULT_EJERCICIOS;
      const expectedRoutineNames = new Set(
        expectedRoutineSeeds.map((routine) => routine.nombre)
      );
      const expectedRoutineIds = data
        .filter((routine) => expectedRoutineNames.has(routine.nombre))
        .map((routine) => routine.id);
      const { data: existingSeedExercises } =
        expectedRoutineIds.length > 0
          ? await supabase
              .from('ejercicios')
              .select('id')
              .in('rutina_id', expectedRoutineIds)
              .limit(1)
          : { data: [] };

      // Recupera usuarios cuya creación inicial alcanzó a guardar las rutinas,
      // pero no los ejercicios porque el frontend moderno se ejecutó antes de
      // que existiera `archived_at` en el proyecto remoto.
      if (expectedRoutineIds.length > 0 && existingSeedExercises?.length === 0) {
        const recovered = await upsertRutinasAndEjercicios(
          expectedRoutineSeeds,
          expectedExerciseSeeds
        );

        if (recovered) {
          const { data: recoveredRutinas } = await supabase
            .from('rutinas')
            .select('*')
            .eq('user_id', user.id)
            .order('orden', { ascending: true });
          setRutinas(
            (recoveredRutinas ?? []).filter(
              (routine) => routine.archived_at == null
            )
          );
          setLoading(false);
          return;
        }
      }

      // Desde este punto las plantillas son propiedad del usuario: no se vuelven
      // a sincronizar con los seeds porque eso desharía sus ediciones.
      setRutinas(data.filter((routine) => routine.archived_at == null));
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
      setRutinas(
        (seededRutinas ?? []).filter((routine) => routine.archived_at == null)
      );
    } else {
      setRutinas([]);
    }
    setLoading(false);
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const handleEditRoutine = (routine: Rutina) => {
    setActionRoutine(null);
    router.push(`/rutina/editar/${routine.id}`);
  };

  const handleDuplicateRoutine = async (routine: Rutina) => {
    if (routineActionLoading) return;

    setRoutineActionLoading(true);
    const { error } = await supabase.rpc('duplicar_rutina', {
      p_rutina_id: routine.id,
    });
    setRoutineActionLoading(false);

    if (error) {
      Alert.alert(
        error.code === 'PGRST202'
          ? 'Servidor pendiente de actualizar'
          : 'No se pudo duplicar',
        error.code === 'PGRST202'
          ? 'Falta aplicar la migración de administración de rutinas en Supabase.'
          : error.message || 'Inténtalo nuevamente.'
      );
      return;
    }

    setActionRoutine(null);
    await loadRutinas();
    Alert.alert('Rutina duplicada', 'La copia ya está disponible y puedes editarla.');
  };

  const archiveRoutine = async (routine: Rutina) => {
    setRoutineActionLoading(true);
    const { error } = await supabase.rpc('archivar_rutina', {
      p_rutina_id: routine.id,
    });
    setRoutineActionLoading(false);

    if (error) {
      Alert.alert(
        error.code === 'PGRST202'
          ? 'Servidor pendiente de actualizar'
          : 'No se pudo eliminar',
        error.code === 'PGRST202'
          ? 'Falta aplicar la migración de administración de rutinas en Supabase.'
          : error.message || 'Inténtalo nuevamente.'
      );
      return;
    }

    setActionRoutine(null);
    setRutinas((current) => current.filter((item) => item.id !== routine.id));
  };

  const handleDeleteRoutine = (routine: Rutina) => {
    if (rutinas.length <= 1) {
      Alert.alert(
        'No se puede eliminar',
        'Debes conservar al menos una rutina disponible.'
      );
      return;
    }

    Alert.alert(
      `¿Eliminar Rutina ${routine.nombre}?`,
      'Esta acción no se puede deshacer. Tu historial de entrenamientos se conservará.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => void archiveRoutine(routine),
        },
      ]
    );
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
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={handleSignOut}
            style={styles.logoutButton}
            accessibilityRole="button"
            accessibilityLabel="Cerrar sesión"
          >
            <LogOut size={24} color="#6b7280" />
          </TouchableOpacity>
          <CoachEntryButton />
        </View>
      </View>

      <ScrollView style={styles.content}>
        <Text style={styles.title}>Selecciona tu rutina</Text>
        <Text style={styles.subtitle}>
          Elige la rutina que quieres realizar hoy
        </Text>

        <View style={styles.rutinasContainer}>
          {rutinas.map((rutina) => (
            <View
              key={rutina.id}
              style={[
                styles.rutinaCard,
                { borderLeftColor: getRoutineColor(rutina.nombre) },
              ]}
            >
              <TouchableOpacity
                style={styles.rutinaMainAction}
                onPress={() => router.push(`/rutina/${rutina.id}`)}
                activeOpacity={0.82}
              >
                <View
                  style={[
                    styles.rutinaIcon,
                    { backgroundColor: getRoutineColor(rutina.nombre) },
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

              <TouchableOpacity
                style={styles.routineMenuButton}
                onPress={() => setActionRoutine(rutina)}
                accessibilityRole="button"
                accessibilityLabel={`Opciones de Rutina ${rutina.nombre}`}
              >
                <MoreVertical size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal
        visible={actionRoutine !== null}
        transparent
        animationType="fade"
        onRequestClose={() => !routineActionLoading && setActionRoutine(null)}
      >
        <Pressable
          style={styles.actionSheetBackdrop}
          onPress={() => !routineActionLoading && setActionRoutine(null)}
        >
          <Pressable
            style={styles.actionSheet}
            onPress={(event) => event.stopPropagation()}
          >
            <View style={styles.actionSheetHeader}>
              <View>
                <Text style={styles.actionSheetTitle}>
                  Rutina {actionRoutine?.nombre}
                </Text>
                <Text style={styles.actionSheetSubtitle} numberOfLines={1}>
                  {actionRoutine?.descripcion || 'Entrenamiento completo'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.actionSheetClose}
                onPress={() => setActionRoutine(null)}
                disabled={routineActionLoading}
              >
                <X size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {routineActionLoading ? (
              <ActivityIndicator style={styles.actionSheetLoader} color="#2563eb" />
            ) : (
              <>
                <RoutineAction
                  icon={<Pencil size={21} color="#2563eb" />}
                  label="Editar rutina"
                  onPress={() => actionRoutine && handleEditRoutine(actionRoutine)}
                />
                <RoutineAction
                  icon={<Copy size={21} color="#2563eb" />}
                  label="Duplicar rutina"
                  onPress={() =>
                    actionRoutine && void handleDuplicateRoutine(actionRoutine)
                  }
                />
                <RoutineAction
                  icon={<Trash2 size={21} color="#dc2626" />}
                  label="Eliminar rutina"
                  danger
                  onPress={() => actionRoutine && handleDeleteRoutine(actionRoutine)}
                />
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function RoutineAction({
  icon,
  label,
  onPress,
  danger = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.actionSheetItem} onPress={onPress}>
      <View style={styles.actionSheetItemIcon}>{icon}</View>
      <Text
        style={[
          styles.actionSheetItemText,
          danger && styles.actionSheetItemTextDanger,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
    paddingVertical: 12,
    paddingLeft: 16,
    paddingRight: 8,
    borderLeftWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  rutinaMainAction: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  routineMenuButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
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
  actionSheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  actionSheet: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: Platform.OS === 'android' ? 30 : 22,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#fff',
  },
  actionSheetHeader: {
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionSheetTitle: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '700',
  },
  actionSheetSubtitle: {
    maxWidth: 260,
    marginTop: 3,
    color: '#6b7280',
    fontSize: 13,
  },
  actionSheetClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
  },
  actionSheetLoader: {
    marginVertical: 38,
  },
  actionSheetItem: {
    minHeight: 56,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionSheetItemIcon: {
    width: 34,
    alignItems: 'center',
  },
  actionSheetItemText: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '600',
  },
  actionSheetItemTextDanger: {
    color: '#dc2626',
  },
});
