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
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import {
  Ejercicio,
  EjercicioRealizado,
  EntrenamientoRealizado,
  Rutina,
} from '@/types/database.types';
import { Check, ChevronDown, ChevronUp, Dumbbell } from 'lucide-react-native';

interface EjercicioRealizadoConEjercicio extends EjercicioRealizado {
  ejercicios: Ejercicio;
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
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadEntrenamientos();
    }
  }, [user]);

  const loadEntrenamientos = async () => {
    const today = new Date();
    const startOfWeek = new Date(today);
    const dayOfWeek = today.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    startOfWeek.setDate(today.getDate() + diff);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const { data } = await supabase
      .from('entrenamientos_realizados')
      .select('*, rutinas(*), ejercicios_realizados(*, ejercicios(*))')
      .eq('user_id', user!.id)
      .gte('fecha', startOfWeek.toISOString().split('T')[0])
      .lte('fecha', endOfWeek.toISOString().split('T')[0])
      .order('fecha', { ascending: true });

    if (data) {
      const workouts = data as EntrenamientoConRutina[];
      setEntrenamientos(workouts);
      setExpandedWorkoutId(workouts[workouts.length - 1]?.id ?? null);
    }

    setLoading(false);
  };

  const getWeekDays = () => {
    const today = new Date();
    const startOfWeek = new Date(today);
    const dayOfWeek = today.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    startOfWeek.setDate(today.getDate() + diff);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const getEntrenamientoForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return entrenamientos.find((e) => e.fecha === dateStr);
  };

  const toggleExpandedWorkout = (workoutId: string) => {
    setExpandedWorkoutId((current) => (current === workoutId ? null : workoutId));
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
        .map((detalle) => detalle.peso_kg)
        .filter((peso): peso is number => peso !== null)
    );

    return weights.length > 0 ? Math.max(...weights) : 0;
  })();

  const dayNames = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const weekDays = getWeekDays();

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
            const isToday = date.toDateString() === new Date().toDateString();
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
                  {date.getDate()}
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
                        {new Date(entrenamiento.fecha).toLocaleDateString(
                          'es-ES',
                          {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                          }
                        )}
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
                        sortedExercises.map((detalle) => (
                          <View key={detalle.id} style={styles.exerciseRow}>
                            <View style={styles.exerciseNameGroup}>
                              <Dumbbell size={16} color="#6b7280" strokeWidth={2} />
                              <Text style={styles.exerciseName}>
                                {detalle.ejercicios?.nombre ?? 'Ejercicio'}
                              </Text>
                            </View>
                            <Text style={styles.exerciseWeight}>
                              {detalle.peso_kg !== null
                                ? `${Number(detalle.peso_kg)} kg`
                                : 'Sin peso'}
                            </Text>
                          </View>
                        ))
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
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  exerciseNameGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exerciseName: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
    flex: 1,
  },
  exerciseWeight: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f766e',
  },
  emptyExerciseText: {
    fontSize: 14,
    color: '#6b7280',
  },
});
