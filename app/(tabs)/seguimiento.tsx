import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  Platform,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import {
  Ejercicio,
  EjercicioRealizado,
  EntrenamientoRealizado,
  Rutina,
} from '@/types/database.types';
import {
  formatWeight,
  getHeaviestWeight,
  getSeriesFromRecord,
} from '@/lib/workoutTracking';
import {
  ChileWeekDay,
  formatChileDate,
  getChileWeekDays,
  getChileWeekRange,
} from '@/lib/chileDate';
import { Check, ChevronDown, ChevronUp, Dumbbell } from 'lucide-react-native';

interface EjercicioRealizadoConEjercicio extends EjercicioRealizado {
  ejercicios: Ejercicio | null;
}

interface EntrenamientoConRutina extends EntrenamientoRealizado {
  rutinas: Rutina;
  ejercicios_realizados: EjercicioRealizadoConEjercicio[];
}

export default function SeguimientoScreen() {
  const [entrenamientos, setEntrenamientos] = useState<
    EntrenamientoConRutina[]
  >([]);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);
  const [expandedExerciseKeys, setExpandedExerciseKeys] = useState<
    Record<string, boolean>
  >({});
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const isFocused = useIsFocused();

  useEffect(() => {
    if (user && isFocused) {
      loadEntrenamientos();
    }
  }, [isFocused, user]);

  const loadEntrenamientos = async () => {
    setLoading(true);
    const { startDateString, endDateString } = getChileWeekRange();

    const { data: workoutRows, error: workoutsError } = await supabase
      .from('entrenamientos_realizados')
      .select('*, rutinas(*)')
      .eq('user_id', user!.id)
      .gte('fecha', startDateString)
      .lte('fecha', endDateString)
      .order('fecha', { ascending: true });

    if (workoutsError) {
      console.error('No se pudieron cargar los entrenamientos:', workoutsError);
      setEntrenamientos([]);
      setExpandedWorkoutId(null);
      setExpandedExerciseKeys({});
      setLoading(false);
      return;
    }

    const workoutsWithRutina =
      ((workoutRows as (EntrenamientoRealizado & { rutinas: Rutina })[] | null) ??
        []);
    const workoutIds = workoutsWithRutina.map((workout) => workout.id);

    let exerciseLogs: EjercicioRealizado[] = [];

    if (workoutIds.length > 0) {
      const { data: exerciseLogRows, error: exerciseLogsError } = await supabase
        .from('ejercicios_realizados')
        .select('*')
        .in('entrenamiento_id', workoutIds);

      if (exerciseLogsError) {
        console.error(
          'No se pudieron cargar los ejercicios realizados:',
          exerciseLogsError
        );
      } else {
        exerciseLogs = (exerciseLogRows as EjercicioRealizado[] | null) ?? [];
      }
    }

    const exerciseIds = Array.from(
      new Set(exerciseLogs.map((exerciseLog) => exerciseLog.ejercicio_id))
    );

    let exercisesById: Record<string, Ejercicio> = {};

    if (exerciseIds.length > 0) {
      const { data: exerciseRows, error: exercisesError } = await supabase
        .from('ejercicios')
        .select('*')
        .in('id', exerciseIds);

      if (exercisesError) {
        console.error('No se pudieron cargar los ejercicios:', exercisesError);
      } else {
        exercisesById = Object.fromEntries(
          (((exerciseRows as Ejercicio[] | null) ?? []).map((exercise) => [
            exercise.id,
            exercise,
          ]))
        );
      }
    }

    const exerciseLogsByWorkoutId = exerciseLogs.reduce<
      Record<string, EjercicioRealizadoConEjercicio[]>
    >((accumulator, exerciseLog) => {
      const workoutExerciseLogs =
        accumulator[exerciseLog.entrenamiento_id] ?? [];

      workoutExerciseLogs.push({
        ...exerciseLog,
        ejercicios: exercisesById[exerciseLog.ejercicio_id] ?? null,
      });

      accumulator[exerciseLog.entrenamiento_id] = workoutExerciseLogs;
      return accumulator;
    }, {});

    const workouts: EntrenamientoConRutina[] = workoutsWithRutina.map(
      (workout) => ({
        ...workout,
        ejercicios_realizados: exerciseLogsByWorkoutId[workout.id] ?? [],
      })
    );
    const visibleWorkouts = Array.from(
      workouts
        .reduce((workoutsByRoutineDate, workout) => {
          const workoutKey = `${workout.fecha}:${workout.rutina_id}`;
          const currentWorkout = workoutsByRoutineDate.get(workoutKey);
          const currentExerciseCount =
            currentWorkout?.ejercicios_realizados.length ?? -1;
          const workoutExerciseCount = workout.ejercicios_realizados.length;
          const currentCreatedAt = currentWorkout
            ? new Date(currentWorkout.created_at).getTime()
            : 0;
          const workoutCreatedAt = new Date(workout.created_at).getTime();

          if (
            !currentWorkout ||
            workoutExerciseCount > currentExerciseCount ||
            (workoutExerciseCount === currentExerciseCount &&
              workoutCreatedAt > currentCreatedAt)
          ) {
            workoutsByRoutineDate.set(workoutKey, workout);
          }

          return workoutsByRoutineDate;
        }, new Map<string, EntrenamientoConRutina>())
        .values()
    ).sort(
      (a, b) =>
        a.fecha.localeCompare(b.fecha) ||
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    setEntrenamientos(visibleWorkouts);
    setExpandedExerciseKeys((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([key]) =>
          visibleWorkouts.some((workout) => key.startsWith(`${workout.id}:`))
        )
      )
    );
    setExpandedWorkoutId((current) => {
      if (
        current &&
        visibleWorkouts.some((workout) => workout.id === current)
      ) {
        return current;
      }

      return visibleWorkouts[visibleWorkouts.length - 1]?.id ?? null;
    });
    setLoading(false);
  };

  const getEntrenamientoForDate = (date: ChileWeekDay) => {
    return entrenamientos.find((e) => e.fecha === date.dateString);
  };

  const toggleExpandedWorkout = (workoutId: string) => {
    setExpandedWorkoutId((current) => (current === workoutId ? null : workoutId));
  };

  const toggleExpandedExercise = (workoutId: string, exerciseLogId: string) => {
    const exerciseKey = `${workoutId}:${exerciseLogId}`;

    setExpandedExerciseKeys((current) => ({
      ...current,
      [exerciseKey]: !current[exerciseKey],
    }));
  };

  const getWorkoutColor = (nombre: string) => {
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

  const getSortedExercises = (entrenamiento: EntrenamientoConRutina) =>
    [...(entrenamiento.ejercicios_realizados ?? [])].sort(
      (a, b) => (a.ejercicios?.orden ?? 0) - (b.ejercicios?.orden ?? 0)
    );

  const heaviestWeight = (() => {
    const weights = entrenamientos.flatMap((entrenamiento) =>
      (entrenamiento.ejercicios_realizados ?? [])
        .map((detalle) =>
          getHeaviestWeight(detalle.peso_kg, detalle.series_realizadas)
        )
        .filter((peso): peso is number => peso !== null)
    );

    return weights.length > 0 ? Math.max(...weights) : 0;
  })();

  const dayNames = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const weekDays = getChileWeekDays();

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
        <Text style={styles.headerTitle}>Seguimiento</Text>
        <Text style={styles.headerSubtitle}>Toca un día para ver ejercicios y pesos</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.calendarContainer}>
          {weekDays.map((date, index) => {
            const entrenamiento = getEntrenamientoForDate(date);
            const isToday = date.isToday;
            const isExpanded = expandedWorkoutId === entrenamiento?.id;

            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.dayCard,
                  isToday && styles.todayCard,
                  entrenamiento && styles.completedCard,
                  isExpanded && styles.expandedDayCard,
                ]}
                activeOpacity={entrenamiento ? 0.85 : 1}
                onPress={() =>
                  entrenamiento ? toggleExpandedWorkout(entrenamiento.id) : undefined
                }
              >
                <Text
                  style={[
                    styles.dayName,
                    isToday && styles.todayText,
                    entrenamiento && styles.completedText,
                  ]}
                >
                  {dayNames[index]}
                </Text>
                <Text
                  style={[
                    styles.dayNumber,
                    isToday && styles.todayText,
                    entrenamiento && styles.completedText,
                  ]}
                >
                  {date.day}
                </Text>

                {entrenamiento ? (
                  <>
                    <View style={styles.completedBadge}>
                      <Check size={16} color="#fff" strokeWidth={3} />
                    </View>
                    <View style={styles.rutinaBadge}>
                      <Text style={styles.rutinaBadgeText}>
                        {entrenamiento.rutinas.nombre}
                      </Text>
                    </View>
                  </>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.statsContainer}>
          <Text style={styles.statsTitle}>Estadísticas de la semana</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{entrenamientos.length}</Text>
              <Text style={styles.statLabel}>Entrenamientos</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {entrenamientos.length > 0
                  ? Math.round((entrenamientos.length / 7) * 100)
                  : 0}
                %
              </Text>
              <Text style={styles.statLabel}>Adherencia</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{heaviestWeight || 0}</Text>
              <Text style={styles.statLabel}>Peso máximo kg</Text>
            </View>
          </View>
        </View>

        {entrenamientos.length > 0 && (
          <View style={styles.historyContainer}>
            <Text style={styles.historyTitle}>Historial</Text>
            {entrenamientos.map((entrenamiento) => {
              const isExpanded = expandedWorkoutId === entrenamiento.id;
              const workoutColor = getWorkoutColor(entrenamiento.rutinas.nombre);
              const sortedExercises = getSortedExercises(entrenamiento);

              return (
                <View key={entrenamiento.id} style={styles.historyCard}>
                  <TouchableOpacity
                    style={styles.historyItem}
                    activeOpacity={0.85}
                    onPress={() => toggleExpandedWorkout(entrenamiento.id)}
                  >
                    <View
                      style={[
                        styles.historyIcon,
                        { backgroundColor: workoutColor },
                      ]}
                    >
                      <Text style={styles.historyIconText}>
                        {entrenamiento.rutinas.nombre}
                      </Text>
                    </View>
                    <View style={styles.historyInfo}>
                      <Text style={styles.historyName}>
                        Rutina {entrenamiento.rutinas.nombre}
                      </Text>
                      <Text style={styles.historyDate}>
                        {formatChileDate(entrenamiento.fecha)}
                      </Text>
                    </View>
                    {isExpanded ? (
                      <ChevronUp size={20} color="#6b7280" strokeWidth={2} />
                    ) : (
                      <ChevronDown size={20} color="#6b7280" strokeWidth={2} />
                    )}
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.exerciseDetails}>
                      {sortedExercises.length > 0 ? (
                        sortedExercises.map((detalle) => {
                          const exerciseKey = `${entrenamiento.id}:${detalle.id}`;
                          const isExerciseExpanded =
                            expandedExerciseKeys[exerciseKey] ?? false;
                          const series = getSeriesFromRecord(
                            detalle.series_realizadas
                          );
                          const bestWeight = getHeaviestWeight(
                            detalle.peso_kg,
                            detalle.series_realizadas
                          );

                          return (
                            <View key={detalle.id} style={styles.exerciseGroup}>
                              <TouchableOpacity
                                style={styles.exerciseRow}
                                activeOpacity={0.85}
                                onPress={() =>
                                  toggleExpandedExercise(
                                    entrenamiento.id,
                                    detalle.id
                                  )
                                }
                              >
                                <View style={styles.exerciseNameGroup}>
                                  <Dumbbell
                                    size={16}
                                    color="#6b7280"
                                    strokeWidth={2}
                                  />
                                  <View style={styles.exerciseTextGroup}>
                                    <Text style={styles.exerciseName}>
                                      {detalle.ejercicios?.nombre ?? 'Ejercicio'}
                                    </Text>
                                    <Text style={styles.exerciseMeta}>
                                      {series.length > 0
                                        ? `${series.length} series registradas`
                                        : 'Sin detalle de series'}
                                    </Text>
                                  </View>
                                </View>

                                <View style={styles.exerciseRightGroup}>
                                  <Text style={styles.exerciseWeight}>
                                    {formatWeight(bestWeight)}
                                  </Text>
                                  {isExerciseExpanded ? (
                                    <ChevronUp
                                      size={18}
                                      color="#6b7280"
                                      strokeWidth={2}
                                    />
                                  ) : (
                                    <ChevronDown
                                      size={18}
                                      color="#6b7280"
                                      strokeWidth={2}
                                    />
                                  )}
                                </View>
                              </TouchableOpacity>

                              {isExerciseExpanded ? (
                                <View style={styles.setsContainer}>
                                  {series.length > 0 ? (
                                    series.map((serie) => (
                                      <View
                                        key={`${detalle.id}-serie-${serie.serie}`}
                                        style={styles.setRow}
                                      >
                                        <Text style={styles.setBadge}>
                                          Serie {serie.serie}
                                        </Text>
                                        <Text style={styles.setValue}>
                                          Reps: {serie.reps ?? '-'}
                                        </Text>
                                        <Text style={styles.setValue}>
                                          Peso: {formatWeight(serie.peso_kg)}
                                        </Text>
                                      </View>
                                    ))
                                  ) : (
                                    <Text style={styles.emptySetText}>
                                      {detalle.peso_kg !== null
                                        ? `Peso registrado: ${formatWeight(detalle.peso_kg)}`
                                        : 'No hay detalle guardado para este ejercicio.'}
                                    </Text>
                                  )}
                                </View>
                              ) : null}
                            </View>
                          );
                        })
                      ) : (
                        <Text style={styles.emptyExerciseText}>
                          No hay ejercicios guardados para este día.
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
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
  calendarContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 8,
  },
  dayCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    minHeight: 100,
  },
  todayCard: {
    borderColor: '#3b82f6',
  },
  completedCard: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  expandedDayCard: {
    transform: [{ scale: 1.02 }],
  },
  dayName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 4,
  },
  dayNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  todayText: {
    color: '#3b82f6',
  },
  completedText: {
    color: '#fff',
  },
  completedBadge: {
    marginTop: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rutinaBadge: {
    marginTop: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rutinaBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  statsContainer: {
    marginTop: 32,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#3b82f6',
  },
  statLabel: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'center',
  },
  historyContainer: {
    marginTop: 32,
    marginBottom: 24,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  historyCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
  },
  historyItem: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyIconText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  historyInfo: {
    flex: 1,
  },
  historyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  historyDate: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
    textTransform: 'capitalize',
  },
  exerciseDetails: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
    backgroundColor: '#f8fafc',
  },
  exerciseGroup: {
    gap: 8,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  exerciseNameGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  exerciseTextGroup: {
    flex: 1,
    gap: 4,
  },
  exerciseName: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
    flex: 1,
  },
  exerciseMeta: {
    fontSize: 12,
    color: '#6b7280',
  },
  exerciseRightGroup: {
    alignItems: 'flex-end',
    gap: 6,
  },
  exerciseWeight: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f766e',
  },
  setsContainer: {
    gap: 8,
    paddingLeft: 24,
  },
  setRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  setBadge: {
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  setValue: {
    backgroundColor: '#fff',
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  emptySetText: {
    fontSize: 13,
    color: '#6b7280',
  },
  emptyExerciseText: {
    fontSize: 14,
    color: '#6b7280',
  },
});
