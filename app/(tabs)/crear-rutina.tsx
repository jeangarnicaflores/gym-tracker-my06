import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Plus, Save } from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { CoachEntryButton } from '@/components/CoachEntryButton';
import {
  EXERCISE_CATALOG,
  EXERCISES_BY_ID,
  type ExerciseCatalogItem,
} from '@/lib/exerciseCatalog';
import {
  getFirstAvailableRoutineLetter,
  getNextRoutineOrder,
} from '@/lib/routines';
import { supabase } from '@/lib/supabase';
import {
  ExerciseDetailModal,
  ExerciseThumbnail,
} from '@/components/ExerciseVisuals';

type ExistingRoutineAssignment = {
  nombre: string;
  orden: number;
};

export default function CreateRoutineScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [routineName, setRoutineName] = useState('');
  const [selectedExerciseIds, setSelectedExerciseIds] = useState<Set<string>>(
    new Set()
  );
  const [saving, setSaving] = useState(false);
  const [detailExercise, setDetailExercise] =
    useState<ExerciseCatalogItem | null>(null);

  const normalizedRoutineName = routineName.trim();
  const selectedCount = selectedExerciseIds.size;
  const canSave =
    normalizedRoutineName.length > 0 && selectedCount > 0 && !saving;

  const toggleExercise = (exerciseId: string) => {
    if (saving) return;

    setSelectedExerciseIds((current) => {
      const next = new Set(current);
      if (next.has(exerciseId)) {
        next.delete(exerciseId);
      } else {
        next.add(exerciseId);
      }
      return next;
    });
  };

  const showSaveError = (message: string) => {
    Alert.alert('No se pudo guardar la rutina', message, [{ text: 'Entendido' }]);
  };

  const handleSave = async () => {
    if (!canSave) return;

    if (!user) {
      showSaveError('Tu sesión ya no está disponible. Inicia sesión nuevamente.');
      return;
    }

    setSaving(true);

    const { data: existingRoutineRows, error: existingRoutinesError } =
      await supabase
        .from('rutinas')
        .select('nombre, orden')
        .eq('user_id', user.id)
        .order('orden', { ascending: true });

    if (existingRoutinesError) {
      console.error(
        'No se pudieron consultar las rutinas antes de crear una nueva:',
        existingRoutinesError
      );
      setSaving(false);
      showSaveError(
        'No pudimos revisar tus rutinas actuales. Comprueba tu conexión e inténtalo otra vez.'
      );
      return;
    }

    const existingRoutines =
      (existingRoutineRows as ExistingRoutineAssignment[] | null) ?? [];
    const routineLetter = getFirstAvailableRoutineLetter(
      existingRoutines.map((routine) => routine.nombre)
    );

    if (!routineLetter) {
      setSaving(false);
      showSaveError(
        'Ya utilizaste todas las letras disponibles para nombrar rutinas.'
      );
      return;
    }

    const routineOrder = getNextRoutineOrder(
      existingRoutines.map((routine) => routine.orden)
    );
    const selectedExercises = Array.from(selectedExerciseIds)
      .map((exerciseId) => EXERCISES_BY_ID.get(exerciseId))
      .filter((exercise) => exercise !== undefined);

    if (selectedExercises.length !== selectedCount) {
      setSaving(false);
      showSaveError(
        'Uno de los ejercicios seleccionados ya no está disponible. Vuelve a seleccionarlos.'
      );
      return;
    }

    const { data: createdRoutine, error: routineError } = await supabase
      .from('rutinas')
      .insert({
        user_id: user.id,
        nombre: routineLetter,
        descripcion: normalizedRoutineName,
        orden: routineOrder,
      })
      .select('id, nombre')
      .single();

    if (routineError || !createdRoutine) {
      console.error('No se pudo crear la rutina:', routineError);
      setSaving(false);
      showSaveError(
        routineError?.code === '23505'
          ? 'Otra rutina ocupó esa letra u orden. Vuelve a intentarlo para asignar el siguiente disponible.'
          : 'No pudimos crear la rutina. Comprueba tu conexión e inténtalo otra vez.'
      );
      return;
    }

    const exercisesPayload = selectedExercises.map((exercise, index) => ({
        rutina_id: createdRoutine.id,
        nombre: exercise.name,
        imagen_url: exercise.imageUrl,
        series: exercise.suggestedSets,
        reps: exercise.reps,
        orden: index + 1,
        catalog_key: exercise.id,
        grupo_muscular: exercise.muscleGroup,
        tipo_equipo: exercise.equipmentType,
        imagen_detalle_url: exercise.detailImageUrl,
        descripcion_tecnica: exercise.technique,
      }));
    let { error: exercisesError } = await supabase
      .from('ejercicios')
      .insert(exercisesPayload);

    const metadataColumnsMissing =
      exercisesError?.code === 'PGRST204' || exercisesError?.code === '42703';

    if (metadataColumnsMissing) {
      const legacyPayload = exercisesPayload.map(
        ({
          catalog_key: _catalogKey,
          grupo_muscular: _muscleGroup,
          tipo_equipo: _equipment,
          imagen_detalle_url: _detailImage,
          descripcion_tecnica: _technique,
          ...legacyExercise
        }) => legacyExercise
      );
      const retry = await supabase.from('ejercicios').insert(legacyPayload);
      exercisesError = retry.error;
    }

    if (exercisesError) {
      console.error(
        'No se pudieron guardar los ejercicios de la rutina:',
        exercisesError
      );
      const { error: rollbackError } = await supabase
        .from('rutinas')
        .delete()
        .eq('id', createdRoutine.id)
        .eq('user_id', user.id);

      if (rollbackError) {
        console.error(
          'No se pudo revertir la rutina incompleta después del error:',
          rollbackError
        );
      }

      setSaving(false);
      showSaveError(
        rollbackError
          ? 'Los ejercicios no se guardaron y no pudimos limpiar la rutina incompleta. Inténtalo nuevamente o contacta soporte.'
          : 'Los ejercicios no se pudieron guardar. No se creó ninguna rutina; inténtalo otra vez.'
      );
      return;
    }

    setSaving(false);
    setRoutineName('');
    setSelectedExerciseIds(new Set());
    Alert.alert(
      'Rutina creada',
      `La Rutina ${createdRoutine.nombre} quedó guardada con ${selectedCount} ${
        selectedCount === 1 ? 'ejercicio' : 'ejercicios'
      }.`
    );
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Crear rutina</Text>
          <View style={styles.headerActions}>
            <CoachEntryButton />
            <TouchableOpacity
              style={[
                styles.headerSaveButton,
                !canSave && styles.disabledIconButton,
              ]}
              onPress={handleSave}
              disabled={!canSave}
              accessibilityRole="button"
              accessibilityLabel="Guardar rutina"
            >
              {saving ? (
                <ActivityIndicator size="small" color="#2563eb" />
              ) : (
                <Save size={23} color={canSave ? '#2563eb' : '#9ca3af'} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TextInput
            style={styles.nameInput}
            value={routineName}
            onChangeText={setRoutineName}
            placeholder="Nombre de la rutina (ej: Rutina D)"
            placeholderTextColor="#9ca3af"
            maxLength={50}
            editable={!saving}
            returnKeyType="done"
            accessibilityLabel="Nombre de la rutina"
          />

          <Text style={styles.instructions}>
            Selecciona ejercicios por sección
          </Text>

          {EXERCISE_CATALOG.map((group) => (
            <View key={group.id} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View
                  style={[styles.sectionDot, { backgroundColor: group.color }]}
                />
                <Text style={styles.sectionTitle}>{group.title}</Text>
              </View>

              <View style={styles.exerciseList}>
                {group.exercises.map((exercise) => {
                  const isSelected = selectedExerciseIds.has(exercise.id);

                  return (
                    <TouchableOpacity
                      key={exercise.id}
                      style={[
                        styles.exerciseCard,
                        { borderLeftColor: group.color },
                        isSelected && styles.selectedExerciseCard,
                      ]}
                      activeOpacity={0.82}
                      onPress={() => setDetailExercise(exercise)}
                      disabled={saving}
                      accessibilityRole="button"
                      accessibilityLabel={`${exercise.name}, ${exercise.suggestedSets} series sugeridas`}
                    >
                      <ExerciseThumbnail
                        imageUrl={exercise.imageUrl}
                        name={exercise.name}
                      />

                      <View style={styles.exerciseInfo}>
                        <Text style={styles.exerciseName}>{exercise.name}</Text>
                        <Text style={styles.exerciseSets}>
                          {exercise.suggestedSets} series sugeridas
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.selectButton,
                          isSelected && styles.selectedButton,
                        ]}
                        onPress={(event) => {
                          event.stopPropagation();
                          toggleExercise(exercise.id);
                        }}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isSelected }}
                        accessibilityLabel={
                          isSelected
                            ? `Quitar ${exercise.name}`
                            : `Agregar ${exercise.name}`
                        }
                      >
                        {isSelected ? (
                          <Check size={19} color="#16a34a" strokeWidth={3} />
                        ) : (
                          <Plus size={19} color="#2563eb" strokeWidth={2.5} />
                        )}
                      </TouchableOpacity>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.saveButton, !canSave && styles.disabledSaveButton]}
            onPress={handleSave}
            disabled={!canSave}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>
                Guardar rutina ({selectedCount}{' '}
                {selectedCount === 1
                  ? 'ejercicio seleccionado'
                  : 'ejercicios seleccionados'}
                )
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <ExerciseDetailModal
        visible={detailExercise !== null}
        exercise={
          detailExercise
            ? {
                name: detailExercise.name,
                muscleGroup: detailExercise.muscleGroup,
                equipmentType: detailExercise.equipmentType,
                thumbnailUrl: detailExercise.imageUrl,
                detailImageUrl: detailExercise.detailImageUrl,
                technique: detailExercise.technique,
                suggestedSets: detailExercise.suggestedSets,
                suggestedReps: detailExercise.reps,
              }
            : null
        }
        isAdded={
          detailExercise
            ? selectedExerciseIds.has(detailExercise.id)
            : false
        }
        onAdd={
          detailExercise
            ? () => toggleExercise(detailExercise.id)
            : undefined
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
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    minHeight: 68,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: '#111827',
    fontSize: 24,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerSaveButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledIconButton: {
    opacity: 0.75,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  nameInput: {
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    color: '#111827',
    fontSize: 16,
  },
  instructions: {
    marginTop: 18,
    marginBottom: 18,
    color: '#374151',
    fontSize: 15,
    fontWeight: '500',
  },
  section: {
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 12,
  },
  sectionDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  sectionTitle: {
    flex: 1,
    color: '#111827',
    fontSize: 17,
    fontWeight: '700',
  },
  exerciseList: {
    gap: 10,
  },
  exerciseCard: {
    minHeight: 72,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderLeftWidth: 4,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  selectedExerciseCard: {
    backgroundColor: '#f0fdf4',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '600',
  },
  exerciseSets: {
    marginTop: 3,
    color: '#9a7b60',
    fontSize: 14,
  },
  selectButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  selectedButton: {
    borderColor: '#16a34a',
    backgroundColor: '#dcfce7',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  saveButton: {
    minHeight: 56,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: '#317bd6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledSaveButton: {
    backgroundColor: '#d1d5db',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
});
