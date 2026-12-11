import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  ImageSourcePropType,
  Alert,
  Platform,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Rutina, Ejercicio } from '@/types/database.types';
import {
  createExerciseLogDraft,
  resizeExerciseLogDraft,
  sanitizeWeightInput,
  serializeSeriesDraft,
} from '@/lib/workoutTracking';
import { getChileDateString } from '@/lib/chileDate';
import { getRoutineColor } from '@/lib/routines';
import { CoachEntryButton } from '@/components/CoachEntryButton';
import { TimerEntryButton } from '@/components/TimerEntryButton';
import { ExerciseDetailModal } from '@/components/ExerciseVisuals';
import { findCatalogExerciseByName } from '@/lib/exerciseCatalog';
import { resolveExerciseImageSource } from '@/lib/exerciseImages';
import { useActiveWorkout } from '@/context/ActiveWorkoutContext';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  Dumbbell,
} from 'lucide-react-native';

const LOCAL_EXERCISE_IMAGES: Record<string, ImageSourcePropType> = {
  'assets/images/Rutina A usuario1/Crunch en polea alta de pie.png': require('../../assets/images/Rutina A usuario1/Crunch en polea alta de pie.png'),
  'assets/images/Rutina A usuario1/Pec Fly (Mariposa).png': require('../../assets/images/Rutina A usuario1/Pec Fly (Mariposa).png'),
  'assets/images/Rutina A usuario1/Press de hombros en máquina.png': require('../../assets/images/Rutina A usuario1/Press de hombros en máquina.png'),
  'assets/images/Rutina A usuario1/Press de pecho en máquina.png': require('../../assets/images/Rutina A usuario1/Press de pecho en máquina.png'),
  'assets/images/Rutina A usuario1/Press superior con barra.png': require('../../assets/images/Rutina A usuario1/Press superior con barra.png'),
  'assets/images/Rutina A usuario1/Tríceps en polea.png': require('../../assets/images/Rutina A usuario1/Tríceps en polea.png'),
  'assets/images/Rutina B usuario1/Crunch abdominal en máquina.png': require('../../assets/images/Rutina B usuario1/Crunch abdominal en máquina.png'),
  'assets/images/Rutina B usuario1/Curl de bíceps en máquina.png': require('../../assets/images/Rutina B usuario1/Curl de bíceps en máquina.png'),
  'assets/images/Rutina B usuario1/Curl martillo en polea.png': require('../../assets/images/Rutina B usuario1/Curl martillo en polea.png'),
  'assets/images/Rutina B usuario1/Face Pull.png': require('../../assets/images/Rutina B usuario1/Face Pull.png'),
  'assets/images/Rutina B usuario1/Jalón al pecho.png': require('../../assets/images/Rutina B usuario1/Jalón al pecho.png'),
  'assets/images/Rutina B usuario1/Remo en máquina con palanca.png': require('../../assets/images/Rutina B usuario1/Remo en máquina con palanca.png'),
  'assets/images/Rutina C usuario1/Abductores en maquina.png': require('../../assets/images/Rutina C usuario1/Abductores en maquina.png'),
  'assets/images/Rutina C usuario1/Curl femoral sentado.webp': require('../../assets/images/Rutina C usuario1/Curl femoral sentado.webp'),
  'assets/images/Rutina C usuario1/Elevación de Talones Sentado en Máquina.png': require('../../assets/images/Rutina C usuario1/Elevación de Talones Sentado en Máquina.png'),
  'assets/images/Rutina C usuario1/Extensión de cuádriceps.png': require('../../assets/images/Rutina C usuario1/Extensión de cuádriceps.png'),
  'assets/images/Rutina C usuario1/Prensa de piernas.png': require('../../assets/images/Rutina C usuario1/Prensa de piernas.png'),
  'assets/images/Rutina A usuario2/Aperturas en Peck Deck (Máquina).png': require('../../assets/images/Rutina A usuario2/Aperturas en Peck Deck (Máquina).png'),
  'assets/images/Rutina A usuario2/Peck Deck (Máquina).png': require('../../assets/images/Rutina A usuario2/Peck Deck (Máquina).png'),
  'assets/images/Rutina A usuario2/Press de Banca (Mancuerna o Barra).png': require('../../assets/images/Rutina A usuario2/Press de Banca (Mancuerna o Barra).png'),
  'assets/images/Rutina A usuario2/Press Militar (Mancuerna o Máquina).png': require('../../assets/images/Rutina A usuario2/Press Militar (Mancuerna o Máquina).png'),
  'assets/images/Rutina A usuario2/Remo en Máquina o Polea Baja.png': require('../../assets/images/Rutina A usuario2/Remo en Máquina o Polea Baja.png'),
  'assets/images/Rutina A usuario2/Tríceps en Polea Alta.png': require('../../assets/images/Rutina A usuario2/Tríceps en Polea Alta.png'),
  'assets/images/Rutina B usuario2/Abdominales Crunch en polea.png': require('../../assets/images/Rutina B usuario2/Abdominales Crunch en polea.png'),
  'assets/images/Rutina B usuario2/Curl femoral sentado.webp': require('../../assets/images/Rutina B usuario2/Curl femoral sentado.webp'),
  'assets/images/Rutina B usuario2/Extensión de cuádriceps.png': require('../../assets/images/Rutina B usuario2/Extensión de cuádriceps.png'),
  'assets/images/Rutina B usuario2/Prensa de Piernas 45.png': require('../../assets/images/Rutina B usuario2/Prensa de Piernas 45.png'),
  'assets/images/Rutina B usuario2/Puntillas en Máquina o Prensa.png': require('../../assets/images/Rutina B usuario2/Puntillas en Máquina o Prensa.png'),
  'assets/images/Rutina C usuario2/Curl de Bíceps (Barra Z o Mancuerna).png': require('../../assets/images/Rutina C usuario2/Curl de Bíceps (Barra Z o Mancuerna).png'),
  'assets/images/Rutina C usuario2/Elevaciones Laterales (Mancuernas).png': require('../../assets/images/Rutina C usuario2/Elevaciones Laterales (Mancuernas).png'),
  'assets/images/Rutina C usuario2/Jalón al pecho.png': require('../../assets/images/Rutina C usuario2/Jalón al pecho.png'),
  'assets/images/Rutina C usuario2/Press de Banca (Mancuerna o Barra).png': require('../../assets/images/Rutina C usuario2/Press de Banca (Mancuerna o Barra).png'),
  'assets/images/Rutina C usuario2/Press Superior (Mancuerna o Máquina).png': require('../../assets/images/Rutina C usuario2/Press Superior (Mancuerna o Máquina).png'),
  'assets/images/Rutina C usuario2/Remo a una mano con mancuerna.png': require('../../assets/images/Rutina C usuario2/Remo a una mano con mancuerna.png'),
  'assets/images/Rutina D usuario2/Abductores en máquina.png': require('../../assets/images/Rutina D usuario2/Abductores en máquina.png'),
  'assets/images/Rutina D usuario2/Elevación de piernas colgado.png': require('../../assets/images/Rutina D usuario2/Elevación de piernas colgado.png'),
  'assets/images/Rutina D usuario2/Peso Muerto Rumano (Mancuerna).png': require('../../assets/images/Rutina D usuario2/Peso Muerto Rumano (Mancuerna).png'),
  'assets/images/Rutina D usuario2/Plancha Abdominal (Plank).png': require('../../assets/images/Rutina D usuario2/Plancha Abdominal (Plank).png'),
  'assets/images/Rutina D usuario2/Zancadas (Lunges).png': require('../../assets/images/Rutina D usuario2/Zancadas (Lunges).png'),
};

const LOCAL_EXERCISE_IMAGES_BY_NAME: Record<string, ImageSourcePropType> = {
  'Abdominales Crunch en polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Abdominales Crunch en polea.png'],
  'Abdominales: Crunch en Polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Abdominales Crunch en polea.png'],
  'Abductores en m?quina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Abductores en maquina.png'],
  'Abductores en maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Abductores en maquina.png'],
  'Abductores en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Abductores en máquina.png'],
  'Aperturas en Peck Deck': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Aperturas en Peck Deck (M?quina).png'],
  'Aperturas en Peck Deck (Máquina)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Aperturas en Peck Deck (Máquina).png'],
  'Crunch abdominal en maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Crunch abdominal en m?quina.png'],
  'Crunch abdominal en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Crunch abdominal en máquina.png'],
  'Crunch en polea alta de pie': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Crunch en polea alta de pie.png'],
  'Curl de Bíceps (Barra Z o Mancuerna)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Curl de Bíceps (Barra Z o Mancuerna).png'],
  'Curl de biceps en maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Curl de b?ceps en m?quina.png'],
  'Curl de bíceps en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Curl de bíceps en máquina.png'],
  'Curl Femoral': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Curl femoral sentado.webp'],
  'Curl femoral sentado': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Curl femoral sentado.webp'],
  'Curl martillo en polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Curl martillo en polea.png'],
  'Elevaci?n de Piernas Colgado': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Elevaci?n de piernas colgado.png'],
  'Elevación de piernas colgado': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Elevación de piernas colgado.png'],
  'Elevacion de Talones Sentado en Maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Elevaci?n de Talones Sentado en M?quina.png'],
  'Elevación de Talones Sentado en Máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Elevación de Talones Sentado en Máquina.png'],
  'Elevaciones Laterales': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Elevaciones Laterales (Mancuernas).png'],
  'Elevaciones Laterales (Mancuernas)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Elevaciones Laterales (Mancuernas).png'],
  'Extension de cuadriceps': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Extensi?n de cu?driceps.png'],
  'Extensión de cuádriceps': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Extensión de cuádriceps.png'],
  'Face Pull': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Face Pull.png'],
  'Jalón al pecho': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Jalón al pecho.png'],
  'Jalon al pecho (polea alta)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Jal?n al pecho.png'],
  'Pec Fly (Mariposa)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Pec Fly (Mariposa).png'],
  'Peck Deck (Máquina)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Peck Deck (Máquina).png'],
  'Peso Muerto Rumano': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Peso Muerto Rumano (Mancuerna).png'],
  'Peso Muerto Rumano (Mancuerna)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Peso Muerto Rumano (Mancuerna).png'],
  'Plancha Abdominal': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Plancha Abdominal (Plank).png'],
  'Plancha Abdominal (Plank)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Plancha Abdominal (Plank).png'],
  'Prensa de piernas': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario1/Prensa de piernas.png'],
  'Prensa de Piernas 45': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Prensa de Piernas 45.png'],
  'Press de Banca (Mancuerna o Barra)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Press de Banca (Mancuerna o Barra).png'],
  'Press de hombros en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Press de hombros en máquina.png'],
  'Press de pecho en maquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Press de pecho en m?quina.png'],
  'Press de pecho en máquina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Press de pecho en máquina.png'],
  'Press Militar (Mancuerna o Máquina)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Press Militar (Mancuerna o Máquina).png'],
  'Press Superior (Mancuerna o Máquina)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Press Superior (Mancuerna o Máquina).png'],
  'Press superior con barra': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Press superior con barra.png'],
  'Puntillas en M?quina': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Puntillas en M?quina o Prensa.png'],
  'Puntillas en Máquina o Prensa': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario2/Puntillas en Máquina o Prensa.png'],
  'Remo a una mano con mancuerna': LOCAL_EXERCISE_IMAGES['assets/images/Rutina C usuario2/Remo a una mano con mancuerna.png'],
  'Remo en máquina con palanca': LOCAL_EXERCISE_IMAGES['assets/images/Rutina B usuario1/Remo en máquina con palanca.png'],
  'Remo en Máquina o Polea Baja': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Remo en Máquina o Polea Baja.png'],
  'Triceps en polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Tr?ceps en polea.png'],
  'Tríceps en polea': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario1/Tríceps en polea.png'],
  'Tríceps en Polea Alta': LOCAL_EXERCISE_IMAGES['assets/images/Rutina A usuario2/Tríceps en Polea Alta.png'],
  'Zancadas (Lunges)': LOCAL_EXERCISE_IMAGES['assets/images/Rutina D usuario2/Zancadas (Lunges).png'],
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

  // Imagenes del catalogo compartido (incluye el catalogo ampliado).
  const sharedFromUrl = resolveExerciseImageSource(imagenUrl);
  if (sharedFromUrl) return sharedFromUrl;
  if (nombre) {
    const catalogImage = findCatalogExerciseByName(nombre)?.imageUrl;
    if (catalogImage) return resolveExerciseImageSource(catalogImage);
  }

  return null;
};

const dedupeExercises = (items: Ejercicio[]) => {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = `${item.orden}-${normalizeImageKey(item.nombre)}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
};

export default function RutinaDetailScreen() {
  const { id } = useLocalSearchParams();
  const routineId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();
  const { user } = useAuth();
  const {
    activeDraft,
    hydrating: draftHydrating,
    startOrResumeRoutine,
    updateActiveDraft,
    prepareActiveSubmission,
    completeActiveSubmission,
    releaseActiveSubmission,
  } = useActiveWorkout();
  const [rutina, setRutina] = useState<Rutina | null>(null);
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [detailExercise, setDetailExercise] = useState<Ejercicio | null>(null);
  const submittingRef = useRef(false);
  const pendingRedirectRef = useRef<string | null>(null);
  const pendingDraftForAnotherRoutine = Boolean(
    activeDraft?.status === 'submission_pending' &&
      activeDraft.routineId !== routineId
  );

  useEffect(() => {
    if (
      !user?.id ||
      !routineId ||
      !pendingDraftForAnotherRoutine ||
      !activeDraft
    ) {
      if (!pendingDraftForAnotherRoutine) {
        pendingRedirectRef.current = null;
      }
      return;
    }

    if (pendingRedirectRef.current !== activeDraft.clientRequestId) {
      pendingRedirectRef.current = activeDraft.clientRequestId;
      Alert.alert(
        'Finalización pendiente',
        'Primero confirma o reintenta la rutina que ya estaba finalizando.',
        [{ text: 'Entendido' }]
      );
    }

    router.replace(`/rutina/${activeDraft.routineId}`);
  }, [
    activeDraft,
    pendingDraftForAnotherRoutine,
    router,
    routineId,
    user?.id,
  ]);

  useEffect(() => {
    if (
      !user?.id ||
      !routineId ||
      draftHydrating ||
      pendingDraftForAnotherRoutine
    ) {
      return;
    }

    let cancelled = false;
    setLoading(true);

    void (async () => {
      const [routineResult, exercisesResult] = await Promise.all([
        supabase
          .from('rutinas')
          .select('*')
          .eq('id', routineId)
          .eq('user_id', user.id)
          .single(),
        supabase
          .from('ejercicios')
          .select('*')
          .eq('rutina_id', routineId)
          .order('orden', { ascending: true }),
      ]);

      if (cancelled) {
        return;
      }

      if (
        routineResult.error ||
        !routineResult.data ||
        routineResult.data.archived_at != null
      ) {
        console.error('No se pudo cargar la rutina:', routineResult.error);
        setRutina(null);
        setEjercicios([]);
        setLoading(false);
        return;
      }

      if (exercisesResult.error) {
        console.error(
          'No se pudieron cargar los ejercicios:',
          exercisesResult.error
        );
        setRutina(routineResult.data);
        setEjercicios([]);
        setLoading(false);
        return;
      }

      // `archived_at` todavía no existe en instalaciones antiguas. Seleccionar
      // todas las columnas funciona en ambos esquemas y, cuando la migración ya
      // está aplicada, filtramos los ejercicios archivados en el cliente.
      const activeExercises = (exercisesResult.data ?? []).filter(
        (exercise) => exercise.archived_at == null
      );
      const uniqueExercises = dedupeExercises(activeExercises);
      const resumedDraft = startOrResumeRoutine({
        userId: user.id,
        routineId,
        workoutDate: getChileDateString(),
        exercises: uniqueExercises.map((ejercicio) => ({
          id: ejercicio.id,
          initialSeriesCount: ejercicio.series,
        })),
      });

      if (!resumedDraft) {
        setRutina(routineResult.data);
        setEjercicios(uniqueExercises);
        setLoading(false);
        return;
      }

      setRutina(routineResult.data);
      setEjercicios(uniqueExercises);
      setLoading(false);
    })().catch((error) => {
      if (!cancelled) {
        console.error('Error inesperado al cargar la rutina:', error);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    draftHydrating,
    pendingDraftForAnotherRoutine,
    routineId,
    startOrResumeRoutine,
    user?.id,
  ]);

  const currentDraft =
    activeDraft &&
    activeDraft.userId === user?.id &&
    activeDraft.routineId === routineId
      ? activeDraft
      : null;
  const exerciseLogs = currentDraft?.exerciseLogs ?? {};
  const expandedExerciseId = currentDraft?.expandedExerciseId ?? null;
  const completedExercises = new Set(
    currentDraft?.completedExerciseIds ?? []
  );
  const draftReadOnly = !currentDraft || currentDraft.status !== 'editing';

  const toggleExercise = (ejercicioId: string) => {
    if (!currentDraft || saving || currentDraft.status !== 'editing') {
      return;
    }

    updateActiveDraft(currentDraft.clientRequestId, (draft) => {
      const nextCompleted = new Set(draft.completedExerciseIds);

      if (nextCompleted.has(ejercicioId)) {
        nextCompleted.delete(ejercicioId);
      } else {
        nextCompleted.add(ejercicioId);
      }

      return {
        ...draft,
        completedExerciseIds: Array.from(nextCompleted),
      };
    });
  };

  const toggleExpandedExercise = (ejercicioId: string) => {
    if (!currentDraft || saving || currentDraft.status !== 'editing') {
      return;
    }

    updateActiveDraft(currentDraft.clientRequestId, (draft) => ({
      ...draft,
      expandedExerciseId:
        draft.expandedExerciseId === ejercicioId ? null : ejercicioId,
    }));
  };

  const getExerciseLog = (ejercicio: Ejercicio) => {
    return exerciseLogs[ejercicio.id] ?? createExerciseLogDraft(ejercicio.series);
  };

  const handleSeriesCountChange = (ejercicio: Ejercicio, delta: number) => {
    if (!currentDraft || saving || currentDraft.status !== 'editing') {
      return;
    }

    updateActiveDraft(currentDraft.clientRequestId, (draft) => {
      const currentLog =
        draft.exerciseLogs[ejercicio.id] ??
        createExerciseLogDraft(ejercicio.series);

      return {
        ...draft,
        exerciseLogs: {
          ...draft.exerciseLogs,
          [ejercicio.id]: resizeExerciseLogDraft(
            currentLog,
            currentLog.seriesCount + delta
          ),
        },
      };
    });
  };

  const handleSetFieldChange = (
    ejercicio: Ejercicio,
    setIndex: number,
    field: 'reps' | 'peso',
    value: string
  ) => {
    if (!currentDraft || saving || currentDraft.status !== 'editing') {
      return;
    }

    updateActiveDraft(currentDraft.clientRequestId, (draft) => {
      const currentLog =
        draft.exerciseLogs[ejercicio.id] ??
        createExerciseLogDraft(ejercicio.series);

      return {
        ...draft,
        exerciseLogs: {
          ...draft.exerciseLogs,
          [ejercicio.id]: {
            ...currentLog,
            sets: currentLog.sets.map((set, index) => {
              if (index !== setIndex) {
                return set;
              }

              if (field === 'peso') {
                return {
                  ...set,
                  peso: sanitizeWeightInput(value),
                };
              }

              return {
                ...set,
                reps: value.slice(0, 20),
              };
            }),
          },
        },
      };
    });
  };

  const getFilledSeriesCount = (ejercicio: Ejercicio) => {
    const exerciseLog = getExerciseLog(ejercicio);

    return exerciseLog.sets
      .slice(0, exerciseLog.seriesCount)
      .filter((set) => set.reps.trim() || set.peso.trim()).length;
  };

  const handleFinishWorkout = async () => {
    if (
      !currentDraft ||
      !routineId ||
      saving ||
      submittingRef.current ||
      currentDraft.status === 'submitted'
    ) {
      return;
    }

    if (
      currentDraft.status === 'editing' &&
      completedExercises.size === 0
    ) {
      Alert.alert(
        'Sin ejercicios',
        'Marca al menos un ejercicio como completado antes de finalizar.',
        [{ text: 'OK' }]
      );
      return;
    }

    const completedExerciseEntries =
      currentDraft.pendingSubmission?.exercises ??
      ejercicios
        .filter((ejercicio) => completedExercises.has(ejercicio.id))
        .map((ejercicio) => {
          const seriesRealizadas = serializeSeriesDraft(
            getExerciseLog(ejercicio)
          );
          const pesosRegistrados = seriesRealizadas
            .map((serie) => serie.peso_kg)
            .filter((peso): peso is number => peso !== null);

          return {
            ejercicio_id: ejercicio.id,
            peso_kg:
              pesosRegistrados.length > 0
                ? Math.max(...pesosRegistrados)
                : null,
            series_realizadas: seriesRealizadas,
          };
        });

    if (completedExerciseEntries.length === 0) {
      console.error(
        'Se intentó guardar un entrenamiento sin detalles de ejercicios.',
        {
          rutinaId: routineId,
          completedExercises: Array.from(completedExercises),
        }
      );
      Alert.alert(
        'Error',
        'No se encontraron ejercicios completos para guardar en el historial.',
        [{ text: 'OK' }]
      );
      return;
    }

    const hasOutOfRangeWeight = completedExerciseEntries.some(
      (exercise) =>
        (exercise.peso_kg !== null && exercise.peso_kg > 9999.99) ||
        exercise.series_realizadas.some(
          (serie) => serie.peso_kg !== null && serie.peso_kg > 9999.99
        )
    );

    if (hasOutOfRangeWeight) {
      Alert.alert(
        'Peso fuera de rango',
        'El peso máximo permitido por serie es 9999,99 kg. Corrige el valor antes de finalizar.',
        [{ text: 'OK' }]
      );
      return;
    }

    submittingRef.current = true;
    setSaving(true);

    try {
      const submission = await prepareActiveSubmission(
        currentDraft.clientRequestId,
        completedExerciseEntries
      );

      if (!submission) {
        Alert.alert(
          'Borrador no guardado',
          'No pudimos asegurar el progreso en el almacenamiento local. Tu sesión sigue en memoria; vuelve a intentar antes de salir.',
          [{ text: 'OK' }]
        );
        return;
      }

      const submitExactPayload = () =>
        supabase.rpc('registrar_entrenamiento', {
          p_rutina_id: routineId,
          p_fecha: submission.workoutDate,
          p_client_request_id: submission.requestId,
          p_ejercicios: submission.exercises,
        });
      const definitiveDatabaseRejections = new Set([
        '22023',
        '42501',
        'P0001',
      ]);
      const isDefinitiveDatabaseRejection = (code?: string) =>
        typeof code === 'string' &&
        definitiveDatabaseRejections.has(code.toUpperCase());

      let submissionResult = await submitExactPayload();
      const backendFunctionMissing =
        submissionResult.error?.code === 'PGRST202';

      if (backendFunctionMissing) {
        const released = await releaseActiveSubmission(submission.requestId);

        Alert.alert(
          'Servidor pendiente de actualizar',
          released
            ? 'Tu progreso sigue guardado en este dispositivo, pero el servidor todavía no tiene la actualización necesaria para registrar el entrenamiento.'
            : 'Tu progreso sigue protegido. No pudimos desbloquear la edición todavía; vuelve a intentarlo.',
          [{ text: 'OK' }]
        );
        return;
      }

      const firstAttemptWasAmbiguous =
        !submissionResult.data &&
        !isDefinitiveDatabaseRejection(submissionResult.error?.code);

      if (firstAttemptWasAmbiguous) {
        // Repetir exactamente la misma solicitud es la verificación segura:
        // el índice único espera una transacción en curso y la RPC compara el
        // fingerprint antes de devolver el UUID existente.
        submissionResult = await submitExactPayload();
      }

      const workoutId = submissionResult.data;
      const workoutError = submissionResult.error;
      const resolvedWorkoutId = workoutId ? String(workoutId) : null;

      if (!resolvedWorkoutId) {
        console.error('No se pudo registrar el entrenamiento:', workoutError);

        if (
          !firstAttemptWasAmbiguous &&
          workoutError &&
          isDefinitiveDatabaseRejection(workoutError.code)
        ) {
          const released = await releaseActiveSubmission(
            submission.requestId
          );

          Alert.alert(
            'No se pudo guardar',
            released
              ? `El servidor rechazó el entrenamiento y puedes corregirlo antes de volver a intentar.\n\nDetalle: ${workoutError.message}`
              : 'El servidor rechazó el entrenamiento, pero no pudimos desbloquear el borrador local todavía. Vuelve a intentar.',
            [{ text: 'OK' }]
          );
          return;
        }

        Alert.alert(
          'No se pudo confirmar',
          workoutError?.message
            ? `Tu progreso quedó protegido para reintentar exactamente el mismo envío.\n\nDetalle: ${workoutError.message}`
            : 'Tu progreso quedó protegido. Pulsa nuevamente “Reintentar finalización” cuando tengas conexión.',
          [{ text: 'OK' }]
        );
        return;
      }

      const localCleanupCompleted = await completeActiveSubmission(
        submission.requestId,
        resolvedWorkoutId
      );

      Alert.alert(
        'Entrenamiento registrado',
        localCleanupCompleted
          ? 'Tu entrenamiento, las series, las repeticiones y los pesos quedaron guardados.'
          : 'Tu entrenamiento quedó guardado. La limpieza local se reintentará automáticamente.',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error('Error inesperado al registrar el entrenamiento:', error);
      Alert.alert(
        'No se pudo confirmar',
        'Tu progreso quedó protegido para reintentar la finalización sin duplicar el entrenamiento.',
        [{ text: 'OK' }]
      );
    } finally {
      submittingRef.current = false;
      setSaving(false);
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

  const allCompleted =
    ejercicios.length > 0 && completedExercises.size === ejercicios.length;
  const canFinalize =
    currentDraft?.status === 'submission_pending' ||
    (currentDraft?.status === 'editing' && allCompleted);

  return (
    <SafeAreaView style={styles.container}>
      <View
        style={[
          styles.header,
          { backgroundColor: getRoutineColor(rutina.nombre) },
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
        <View style={styles.headerActions}>
          <TimerEntryButton tone="onColor" />
          <CoachEntryButton tone="onColor" />
        </View>
      </View>

      <ScrollView style={styles.content}>
        {ejercicios.map((ejercicio) => {
          const isCompleted = completedExercises.has(ejercicio.id);
          const isExpanded = expandedExerciseId === ejercicio.id;
          const exerciseLog = getExerciseLog(ejercicio);
          const filledSeriesCount = getFilledSeriesCount(ejercicio);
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
              <View style={styles.ejercicioTopRow}>
              <TouchableOpacity
                onPress={() => setDetailExercise(ejercicio)}
                activeOpacity={0.82}
                accessibilityLabel={`Ver detalle de ${ejercicio.nombre}`}
              >
                {imageSource ? (
                  <Image
                    source={imageSource}
                    style={styles.ejercicioImage}
                    resizeMode="cover"
                    resizeMethod="resize"
                    fadeDuration={0}
                  />
                ) : (
                  <View style={styles.ejercicioImagePlaceholder}>
                    <Dumbbell size={23} color="#94a3b8" />
                  </View>
                )}
              </TouchableOpacity>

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
                <Text style={styles.ejercicioProgressText}>
                  Hoy: {exerciseLog.seriesCount} series
                  {filledSeriesCount > 0 ? `, ${filledSeriesCount} con datos` : ''}
                </Text>
              </View>

              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.expandButton}
                  onPress={() => toggleExpandedExercise(ejercicio.id)}
                  disabled={saving || draftReadOnly}
                  activeOpacity={0.85}
                >
                  <Text style={styles.expandButtonText}>
                    {isExpanded ? 'Ocultar' : 'Registrar series'}
                  </Text>
                  {isExpanded ? (
                    <ChevronUp size={18} color="#2563eb" strokeWidth={2.5} />
                  ) : (
                    <ChevronDown size={18} color="#2563eb" strokeWidth={2.5} />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.checkbox,
                    isCompleted && styles.checkboxCompleted,
                  ]}
                  onPress={() => toggleExercise(ejercicio.id)}
                  disabled={saving || draftReadOnly}
                  activeOpacity={0.8}
                >
                  {isCompleted && (
                    <Check size={20} color="#fff" strokeWidth={3} />
                  )}
                </TouchableOpacity>
              </View>
              </View>

              {isExpanded ? (
                <View style={styles.seriesPanel}>
                  <View style={styles.seriesHeaderRow}>
                    <View style={styles.seriesHeaderTextGroup}>
                      <Text style={styles.seriesPanelTitle}>
                        Series realizadas hoy
                      </Text>
                      <Text style={styles.seriesPanelHint}>
                        Objetivo sugerido: {ejercicio.series} series de{' '}
                        {ejercicio.reps} reps
                      </Text>
                    </View>

                    <View style={styles.seriesStepper}>
                      <TouchableOpacity
                        style={[
                          styles.seriesStepperButton,
                          (draftReadOnly || exerciseLog.seriesCount <= 1) &&
                            styles.seriesStepperButtonDisabled,
                        ]}
                        onPress={() => handleSeriesCountChange(ejercicio, -1)}
                        disabled={
                          saving || draftReadOnly || exerciseLog.seriesCount <= 1
                        }
                      >
                        <Minus size={16} color="#111827" strokeWidth={2.5} />
                      </TouchableOpacity>

                      <Text style={styles.seriesStepperValue}>
                        {exerciseLog.seriesCount}
                      </Text>

                      <TouchableOpacity
                        style={[
                          styles.seriesStepperButton,
                          (draftReadOnly || exerciseLog.seriesCount >= 12) &&
                            styles.seriesStepperButtonDisabled,
                        ]}
                        onPress={() => handleSeriesCountChange(ejercicio, 1)}
                        disabled={
                          saving || draftReadOnly || exerciseLog.seriesCount >= 12
                        }
                      >
                        <Plus size={16} color="#111827" strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {exerciseLog.sets
                    .slice(0, exerciseLog.seriesCount)
                    .map((set, index) => (
                      <View
                        key={`${ejercicio.id}-serie-${index + 1}`}
                        style={styles.setCard}
                      >
                        <Text style={styles.setCardTitle}>
                          Serie {index + 1}
                        </Text>
                        <View style={styles.setInputsRow}>
                          <View style={styles.setInputGroup}>
                            <Text style={styles.setLabel}>Reps hechas</Text>
                            <TextInput
                              value={set.reps}
                              onChangeText={(value) =>
                                handleSetFieldChange(
                                  ejercicio,
                                  index,
                                  'reps',
                                  value
                                )
                              }
                              placeholder={ejercicio.reps}
                              style={styles.setInput}
                              placeholderTextColor="#9ca3af"
                              editable={!saving && !draftReadOnly}
                            />
                          </View>

                          <View
                            style={[
                              styles.setInputGroup,
                              styles.setInputGroupCompact,
                            ]}
                          >
                            <Text style={styles.setLabel}>Peso (kg)</Text>
                            <TextInput
                              value={set.peso}
                              onChangeText={(value) =>
                                handleSetFieldChange(
                                  ejercicio,
                                  index,
                                  'peso',
                                  value
                                )
                              }
                              placeholder="Ej: 25"
                              keyboardType="decimal-pad"
                              style={styles.setInput}
                              placeholderTextColor="#9ca3af"
                              editable={!saving && !draftReadOnly}
                            />
                          </View>
                        </View>
                      </View>
                    ))}
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.finishButton,
            (!canFinalize || saving) && styles.finishButtonDisabled,
          ]}
          onPress={handleFinishWorkout}
          disabled={!canFinalize || saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Check size={24} color="#fff" strokeWidth={2} />
              <Text style={styles.finishButtonText}>
                {currentDraft?.status === 'submission_pending'
                  ? 'Reintentar finalización'
                  : allCompleted
                  ? 'Finalizar Entrenamiento'
                  : `Completa ${ejercicios.length - completedExercises.size} ejercicio${ejercicios.length - completedExercises.size !== 1 ? 's' : ''} mas`}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <ExerciseDetailModal
        visible={detailExercise !== null}
        exercise={
          detailExercise
            ? (() => {
                const catalog = findCatalogExerciseByName(detailExercise.nombre);
                return {
                  name: detailExercise.nombre,
                  muscleGroup:
                    detailExercise.grupo_muscular ||
                    catalog?.muscleGroup ||
                    'General',
                  equipmentType:
                    detailExercise.tipo_equipo ||
                    catalog?.equipmentType ||
                    'Equipamiento',
                  thumbnailUrl: detailExercise.imagen_url,
                  detailImageUrl:
                    detailExercise.imagen_detalle_url ||
                    catalog?.detailImageUrl ||
                    detailExercise.imagen_url,
                  technique:
                    detailExercise.descripcion_tecnica ||
                    catalog?.technique ||
                    'Usa un rango cómodo y controla cada repetición manteniendo una postura estable.',
                  suggestedSets: detailExercise.series,
                  suggestedReps: detailExercise.reps,
                };
              })()
            : null
        }
        imageSource={
          detailExercise
            ? resolveExerciseImage(
                detailExercise.imagen_detalle_url || detailExercise.imagen_url,
                detailExercise.nombre
              )
            : null
        }
        onClose={() => setDetailExercise(null)}
      />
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
    paddingBottom: 24,
  },
  ejercicioCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    gap: 14,
  },
  ejercicioCardCompleted: {
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
  },
  ejercicioTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ejercicioImage: {
    width: 54,
    height: 54,
    borderRadius: 8,
  },
  ejercicioImagePlaceholder: {
    width: 54,
    height: 54,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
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
  ejercicioProgressText: {
    fontSize: 12,
    color: '#0f766e',
    fontWeight: '600',
    marginTop: 6,
  },
  cardActions: {
    alignItems: 'flex-end',
    gap: 12,
    width: 132,
  },
  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#eff6ff',
    width: '100%',
  },
  expandButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563eb',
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
  seriesPanel: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 14,
    gap: 12,
  },
  seriesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  seriesHeaderTextGroup: {
    flex: 1,
    gap: 4,
  },
  seriesPanelTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  seriesPanelHint: {
    fontSize: 13,
    color: '#6b7280',
  },
  seriesStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  seriesStepperButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  seriesStepperButtonDisabled: {
    opacity: 0.4,
  },
  seriesStepperValue: {
    minWidth: 20,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  setCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
    gap: 10,
  },
  setCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  setInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  setInputGroup: {
    flex: 1,
    gap: 6,
  },
  setInputGroupCompact: {
    maxWidth: 130,
  },
  setLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
  },
  setInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#fff',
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
