import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Check, Plus, Save, X } from 'lucide-react-native';
import { CoachEntryButton } from '@/components/CoachEntryButton';
import { ReorderableList } from '@/components/ReorderableList';
import {
  ExerciseDetailModal,
  ExerciseThumbnail,
  type ExerciseVisualData,
} from '@/components/ExerciseVisuals';
import { useAuth } from '@/context/AuthContext';
import {
  EXERCISE_CATALOG,
  findCatalogExerciseByName,
  type ExerciseCatalogItem,
} from '@/lib/exerciseCatalog';
import { supabase } from '@/lib/supabase';
import type { Ejercicio, Rutina } from '@/types/database.types';

type EditableExercise = {
  key: string;
  id?: string;
  catalogKey?: string;
  name: string;
  imageUrl: string;
  detailImageUrl: string;
  muscleGroup: string;
  equipmentType: string;
  technique: string;
  suggestedSets: number;
  suggestedReps: string;
};

const normalizeName = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const fromCatalog = (exercise: ExerciseCatalogItem): EditableExercise => ({
  key: `catalog:${exercise.id}`,
  catalogKey: exercise.id,
  name: exercise.name,
  imageUrl: exercise.imageUrl,
  detailImageUrl: exercise.detailImageUrl,
  muscleGroup: exercise.muscleGroup,
  equipmentType: exercise.equipmentType,
  technique: exercise.technique,
  suggestedSets: exercise.suggestedSets,
  suggestedReps: exercise.reps,
});

const fromDatabase = (exercise: Ejercicio): EditableExercise => {
  const catalog = findCatalogExerciseByName(exercise.nombre);

  return {
    key: `db:${exercise.id}`,
    id: exercise.id,
    catalogKey: exercise.catalog_key ?? catalog?.id,
    name: exercise.nombre,
    imageUrl: exercise.imagen_url || catalog?.imageUrl || '',
    detailImageUrl:
      exercise.imagen_detalle_url || catalog?.detailImageUrl || exercise.imagen_url || '',
    muscleGroup: exercise.grupo_muscular || catalog?.muscleGroup || 'General',
    equipmentType: exercise.tipo_equipo || catalog?.equipmentType || 'Equipamiento',
    technique:
      exercise.descripcion_tecnica ||
      catalog?.technique ||
      'Usa un rango cómodo y controla cada repetición, manteniendo una postura estable.',
    suggestedSets: exercise.series,
    suggestedReps: exercise.reps,
  };
};

const toVisualData = (exercise: EditableExercise): ExerciseVisualData => ({
  name: exercise.name,
  muscleGroup: exercise.muscleGroup,
  equipmentType: exercise.equipmentType,
  thumbnailUrl: exercise.imageUrl,
  detailImageUrl: exercise.detailImageUrl,
  technique: exercise.technique,
  suggestedSets: exercise.suggestedSets,
  suggestedReps: exercise.suggestedReps,
});

export default function EditRoutineScreen() {
  const { id } = useLocalSearchParams();
  const routineId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();
  const { user } = useAuth();
  const [routine, setRoutine] = useState<Rutina | null>(null);
  const [routineName, setRoutineName] = useState('');
  const [exercises, setExercises] = useState<EditableExercise[]>([]);
  const [showCatalog, setShowCatalog] = useState(false);
  const [detailExercise, setDetailExercise] = useState<EditableExercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.id || !routineId) return;

    let cancelled = false;
    setLoading(true);

    void Promise.all([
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
    ]).then(([routineResult, exerciseResult]) => {
      if (cancelled) return;

      if (
        routineResult.error ||
        !routineResult.data ||
        routineResult.data.archived_at != null ||
        exerciseResult.error
      ) {
        setLoading(false);
        Alert.alert('No se pudo abrir la rutina', 'Comprueba tu conexión e inténtalo nuevamente.', [
          { text: 'Volver', onPress: () => router.back() },
        ]);
        return;
      }

      const activeExercises = (exerciseResult.data ?? []).filter(
        (exercise) => exercise.archived_at == null
      );
      setRoutine(routineResult.data as Rutina);
      setRoutineName(routineResult.data.descripcion || `Rutina ${routineResult.data.nombre}`);
      setExercises((activeExercises as Ejercicio[]).map(fromDatabase));
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [routineId, router, user?.id]);

  const selectedNames = useMemo(
    () => new Set(exercises.map((exercise) => normalizeName(exercise.name))),
    [exercises]
  );

  const [dragging, setDragging] = useState(false);
  const lastDragEndRef = useRef(0);

  const handleDragStateChange = useCallback((active: boolean) => {
    setDragging(active);
    if (!active) lastDragEndRef.current = Date.now();
  }, []);

  /** Mueve un ejercicio a otra posicion; el orden se guarda al guardar. */
  const moveExercise = useCallback((fromIndex: number, toIndex: number) => {
    setExercises((current) => {
      if (fromIndex < 0 || fromIndex >= current.length) return current;
      const next = current.slice();
      const [moved] = next.splice(fromIndex, 1);
      next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, moved);
      return next;
    });
  }, []);

  const removeExercise = (key: string) => {
    if (saving) return;
    setExercises((current) => current.filter((exercise) => exercise.key !== key));
    setDetailExercise((current) => (current?.key === key ? null : current));
  };

  const addCatalogExercise = (catalogExercise: ExerciseCatalogItem) => {
    if (saving) return;
    const normalized = normalizeName(catalogExercise.name);
    const existing = exercises.find(
      (exercise) => normalizeName(exercise.name) === normalized
    );

    if (existing) {
      removeExercise(existing.key);
      return;
    }

    setExercises((current) => [...current, fromCatalog(catalogExercise)]);
  };

  const handleSave = async () => {
    if (!routine || !routineId || saving) return;

    const normalizedRoutineName = routineName.trim();
    if (!normalizedRoutineName) {
      Alert.alert('Falta el nombre', 'Escribe un nombre para la rutina.');
      return;
    }
    if (exercises.length < 1) {
      Alert.alert('No se puede guardar', 'La rutina debe tener al menos 1 ejercicio');
      return;
    }

    setSaving(true);
    const payload = exercises.map((exercise, index) => ({
      id: exercise.id ?? null,
      catalog_key: exercise.catalogKey ?? null,
      nombre: exercise.name,
      imagen_url: exercise.imageUrl,
      imagen_detalle_url: exercise.detailImageUrl,
      grupo_muscular: exercise.muscleGroup,
      tipo_equipo: exercise.equipmentType,
      descripcion_tecnica: exercise.technique,
      series: exercise.suggestedSets,
      reps: exercise.suggestedReps,
      orden: index + 1,
    }));

    const { error } = await supabase.rpc('guardar_plantilla_rutina', {
      p_rutina_id: routineId,
      p_descripcion: normalizedRoutineName,
      p_ejercicios: payload,
    });
    setSaving(false);

    if (error) {
      Alert.alert(
        error.code === 'PGRST202' ? 'Servidor pendiente de actualizar' : 'No se pudo guardar',
        error.code === 'PGRST202'
          ? 'Falta aplicar la migración de edición de rutinas en Supabase.'
          : error.message || 'Inténtalo nuevamente.'
      );
      return;
    }

    Alert.alert('Cambios guardados', `Rutina ${routine.nombre} actualizada.`, [
      { text: 'Listo', onPress: () => router.back() },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (!routine) return null;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerIconButton} onPress={() => router.back()}>
            <ArrowLeft size={23} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Editar rutina {routine.nombre}</Text>
          <View style={styles.headerActions}>
            <CoachEntryButton />
            <TouchableOpacity
              style={styles.headerIconButton}
              onPress={handleSave}
              disabled={saving}
              accessibilityLabel="Guardar cambios"
            >
              {saving ? (
                <ActivityIndicator size="small" color="#2563eb" />
              ) : (
                <Save size={22} color="#2563eb" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEnabled={!dragging}
        >
          <Text style={styles.inputLabel}>Nombre de la rutina</Text>
          <TextInput
            style={styles.nameInput}
            value={routineName}
            onChangeText={setRoutineName}
            maxLength={80}
            editable={!saving}
            placeholder="Nombre de la rutina"
            placeholderTextColor="#9ca3af"
          />

          <Text style={styles.sectionHeading}>Ejercicios incluidos</Text>
          {exercises.length > 1 ? (
            <Text style={styles.reorderHint}>
              Mantén presionado un ejercicio y arrástralo para cambiar el orden.
            </Text>
          ) : null}
          <ReorderableList
            items={exercises}
            keyExtractor={(exercise) => exercise.key}
            gap={10}
            onReorder={moveExercise}
            onDragStateChange={handleDragStateChange}
            renderItem={(exercise) => (
              <TouchableOpacity
                style={styles.selectedCard}
                onPress={() => {
                  // Al soltar un arrastre no se abre el detalle.
                  if (Date.now() - lastDragEndRef.current < 400) return;
                  setDetailExercise(exercise);
                }}
                activeOpacity={0.84}
              >
                <ExerciseThumbnail imageUrl={exercise.imageUrl} name={exercise.name} />
                <View style={styles.exerciseInfo}>
                  <Text style={styles.exerciseName}>{exercise.name}</Text>
                  <Text style={styles.exerciseMeta}>
                    {exercise.suggestedSets} series · {exercise.suggestedReps} reps
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={(event) => {
                    event.stopPropagation();
                    removeExercise(exercise.key);
                  }}
                  accessibilityLabel={`Quitar ${exercise.name}`}
                >
                  <X size={19} color="#dc2626" strokeWidth={2.5} />
                </TouchableOpacity>
              </TouchableOpacity>
            )}
          />

          <TouchableOpacity
            style={styles.addAnotherButton}
            onPress={() => setShowCatalog((current) => !current)}
          >
            <Plus size={20} color="#2563eb" />
            <Text style={styles.addAnotherText}>
              {showCatalog ? 'Ocultar selector' : 'Agregar otro ejercicio'}
            </Text>
          </TouchableOpacity>

          {showCatalog ? (
            <View style={styles.catalogContainer}>
              {EXERCISE_CATALOG.map((group) => (
                <View key={group.id} style={styles.catalogSection}>
                  <View style={styles.catalogHeader}>
                    <View style={[styles.sectionDot, { backgroundColor: group.color }]} />
                    <Text style={styles.catalogTitle}>{group.title}</Text>
                  </View>

                  <View style={styles.catalogList}>
                    {group.exercises.map((exercise) => {
                      const isSelected = selectedNames.has(normalizeName(exercise.name));
                      return (
                        <TouchableOpacity
                          key={exercise.id}
                          style={[
                            styles.catalogCard,
                            { borderLeftColor: group.color },
                            isSelected && styles.catalogCardSelected,
                          ]}
                          onPress={() => setDetailExercise(fromCatalog(exercise))}
                        >
                          <ExerciseThumbnail imageUrl={exercise.imageUrl} name={exercise.name} />
                          <View style={styles.exerciseInfo}>
                            <Text style={styles.exerciseName}>{exercise.name}</Text>
                            <Text style={styles.exerciseMeta}>
                              {exercise.suggestedSets} series sugeridas
                            </Text>
                          </View>
                          <TouchableOpacity
                            style={[styles.catalogAddButton, isSelected && styles.catalogAddedButton]}
                            onPress={(event) => {
                              event.stopPropagation();
                              addCatalogExercise(exercise);
                            }}
                            accessibilityLabel={
                              isSelected ? `Quitar ${exercise.name}` : `Agregar ${exercise.name}`
                            }
                          >
                            {isSelected ? (
                              <Check size={18} color="#16a34a" strokeWidth={3} />
                            ) : (
                              <Plus size={18} color="#2563eb" strokeWidth={2.5} />
                            )}
                          </TouchableOpacity>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.saveButton, (saving || exercises.length === 0) && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Guardar cambios</Text>
            )}
          </TouchableOpacity>
          {exercises.length === 0 ? (
            <Text style={styles.validationText}>La rutina debe tener al menos 1 ejercicio</Text>
          ) : null}
        </View>
      </KeyboardAvoidingView>

      <ExerciseDetailModal
        visible={detailExercise !== null}
        exercise={detailExercise ? toVisualData(detailExercise) : null}
        isAdded={
          detailExercise
            ? selectedNames.has(normalizeName(detailExercise.name))
            : false
        }
        onAdd={
          detailExercise
            ? () => {
                const catalog = EXERCISE_CATALOG.flatMap((group) => group.exercises).find(
                  (exercise) => normalizeName(exercise.name) === normalizeName(detailExercise.name)
                );
                if (catalog) addCatalogExercise(catalog);
                else removeExercise(detailExercise.key);
              }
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
  },
  keyboardContainer: { flex: 1 },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f9fafb',
  },
  header: {
    minHeight: 70,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    color: '#111827',
    fontSize: 21,
    fontWeight: '700',
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  content: { flex: 1 },
  contentContainer: { padding: 20, paddingBottom: 28 },
  inputLabel: {
    marginBottom: 8,
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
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
  sectionHeading: {
    marginTop: 22,
    marginBottom: 12,
    color: '#111827',
    fontSize: 18,
    fontWeight: '700',
  },
  reorderHint: { color: '#6b7280', fontSize: 13, marginTop: -4, marginBottom: 10 },
  selectedCard: {
    minHeight: 76,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  exerciseInfo: { flex: 1 },
  exerciseName: { color: '#111827', fontSize: 15, fontWeight: '600' },
  exerciseMeta: { marginTop: 4, color: '#6b7280', fontSize: 13 },
  removeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fef2f2',
  },
  addAnotherButton: {
    minHeight: 48,
    marginTop: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderStyle: 'dashed',
    backgroundColor: '#eff6ff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addAnotherText: { color: '#2563eb', fontSize: 15, fontWeight: '700' },
  catalogContainer: { marginTop: 22 },
  catalogSection: { marginBottom: 22 },
  catalogHeader: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 10 },
  sectionDot: { width: 9, height: 9, borderRadius: 5 },
  catalogTitle: { color: '#111827', fontSize: 16, fontWeight: '700' },
  catalogList: { gap: 9 },
  catalogCard: {
    minHeight: 74,
    padding: 11,
    borderRadius: 12,
    borderLeftWidth: 4,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  catalogCardSelected: { backgroundColor: '#f0fdf4' },
  catalogAddButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#2563eb',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catalogAddedButton: { borderColor: '#16a34a', backgroundColor: '#dcfce7' },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'android' ? 26 : 14,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  saveButton: {
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: '#317bd6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: { backgroundColor: '#d1d5db' },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  validationText: {
    marginTop: 8,
    color: '#dc2626',
    fontSize: 12,
    textAlign: 'center',
  },
});
