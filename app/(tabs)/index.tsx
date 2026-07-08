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
  const router = useRouter();
  const { signOut, user } = useAuth();
  const isCustomUserusuario1 = user?.rut === 'usuario1';
  const isCustomUserusuario2 = user?.rut === 'usuario2';

  useEffect(() => {
    if (user) {
      loadRutinas();
    }
  }, [user]);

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
  };

  type ExercisePayload = {
    rutina_id: string;
    nombre: string;
    imagen_url: string;
    series: number;
    reps: string;
    orden: number;
  };

  const hasUnexpectedExerciseState = (
    currentExercises: { nombre: string }[],
    expectedExercises: readonly SeedEjercicio[]
  ) => {
    const currentNames = currentExercises.map((ejercicio) => ejercicio.nombre);
    const expectedNames = expectedExercises.map((ejercicio) => ejercicio.nombre);

    if (expectedNames.some((nombre) => !currentNames.includes(nombre))) {
      return true;
    }

    if (
      expectedNames.some(
        (nombre) =>
          currentNames.filter((currentName) => currentName === nombre).length > 1
      )
    ) {
      return true;
    }

    return false;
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

    const rutinaIds = rutinasUpserted.map((rutina) => rutina.id);
    const { data: currentExerciseRows, error: currentExercisesError } =
      rutinaIds.length > 0
        ? await supabase
            .from('ejercicios')
            .select('id, rutina_id, nombre, orden')
            .in('rutina_id', rutinaIds)
        : { data: [], error: null };

    if (currentExercisesError) {
      return false;
    }

    const currentExercises =
      (currentExerciseRows as ExistingEjercicio[] | null) ?? [];
    const usedExerciseIds = new Set<string>();
    const exercisesToInsert: ExercisePayload[] = [];
    const updateResults = await Promise.all(
      ejerciciosSeed.map(async (ejercicio) => {
        const rutinaId = rutinaIdByNombre.get(ejercicio.rutina);

        if (!rutinaId) {
          return { error: null };
        }

        const existingExercise = currentExercises.find(
          (currentExercise) =>
            currentExercise.rutina_id === rutinaId &&
            !usedExerciseIds.has(currentExercise.id) &&
            (currentExercise.orden === ejercicio.orden ||
              currentExercise.nombre === ejercicio.nombre)
        );

        const exercisePayload = {
          rutina_id: rutinaId,
          nombre: ejercicio.nombre,
          imagen_url: ejercicio.imagen_url,
          series: ejercicio.series,
          reps: ejercicio.reps,
          orden: ejercicio.orden,
        };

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
      .filter((currentExercise) => !usedExerciseIds.has(currentExercise.id))
      .map((currentExercise) => currentExercise.id);

    if (staleExerciseIds.length > 0) {
      const { data: referencedExerciseRows, error: referencedExercisesError } =
        await supabase
          .from('ejercicios_realizados')
          .select('ejercicio_id')
          .in('ejercicio_id', staleExerciseIds);

      if (!referencedExercisesError) {
        const referencedExerciseIds = new Set(
          ((referencedExerciseRows as { ejercicio_id: string }[] | null) ?? [])
            .map((exercise) => exercise.ejercicio_id)
        );
        const deletableExerciseIds = staleExerciseIds.filter(
          (exerciseId) => !referencedExerciseIds.has(exerciseId)
        );

        if (deletableExerciseIds.length > 0) {
          await supabase.from('ejercicios').delete().in('id', deletableExerciseIds);
        }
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
      if (isCustomUserusuario1) {
        const routineC = data.find((rutina) => rutina.nombre === 'C');
        const { data: currentExercises } = await supabase
          .from('ejercicios')
          .select('nombre')
          .in(
            'rutina_id',
            data.map((rutina) => rutina.id)
          );

        const exerciseNames = new Set(
          (currentExercises ?? []).map((ejercicio) => ejercicio.nombre)
        );
        const hasDuplicatedOrUnexpectedExercises = hasUnexpectedExerciseState(
          currentExercises ?? [],
          CUSTOM_EJERCICIOS_usuario1
        );
        if (
          data.length !== CUSTOM_RUTINAS_usuario1.length ||
          routineC?.descripcion !== 'Dia C - Piernas' ||
          hasDuplicatedOrUnexpectedExercises ||
          !exerciseNames.has('Press superior con barra') ||
          !exerciseNames.has('Crunch en polea alta de pie') ||
          !exerciseNames.has('Elevación de Talones Sentado en Máquina') ||
          !exerciseNames.has('Abductores en maquina')
        ) {
          const updated = await upsertRutinasAndEjercicios(
            CUSTOM_RUTINAS_usuario1,
            CUSTOM_EJERCICIOS_usuario1
          );

          if (updated) {
            const { data: refreshedRutinas } = await supabase
              .from('rutinas')
              .select('*')
              .eq('user_id', user.id)
              .order('orden', { ascending: true });
            setRutinas(refreshedRutinas ?? []);
            setLoading(false);
            return;
          }
        }
      }

      if (
        isCustomUserusuario2 &&
        (data.length !== CUSTOM_RUTINAS_usuario2.length ||
          !data.some((rutina) => rutina.nombre === 'D'))
      ) {
        const updated = await upsertRutinasAndEjercicios(
          CUSTOM_RUTINAS_usuario2,
          CUSTOM_EJERCICIOS_usuario2
        );
        if (updated) {
          const { data: refreshedRutinas } = await supabase
            .from('rutinas')
            .select('*')
            .eq('user_id', user.id)
            .order('orden', { ascending: true });
          setRutinas(refreshedRutinas ?? []);
          setLoading(false);
          return;
        }
      }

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
