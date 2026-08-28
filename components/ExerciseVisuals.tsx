import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  type ImageSourcePropType,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Dumbbell, Plus, X } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { resolveExerciseImageSource } from '@/lib/exerciseImages';

export type ExerciseVisualData = {
  name: string;
  muscleGroup: string;
  equipmentType: string;
  thumbnailUrl?: string | null;
  detailImageUrl?: string | null;
  technique: string;
  suggestedSets: number;
  suggestedReps: string;
};

type ExerciseThumbnailProps = {
  imageUrl?: string | null;
  name: string;
  size?: number;
  source?: ImageSourcePropType | null;
};

export function ExerciseThumbnail({
  imageUrl,
  name,
  size = 52,
  source,
}: ExerciseThumbnailProps) {
  const [useOriginalUrl, setUseOriginalUrl] = useState(false);

  useEffect(() => {
    setUseOriginalUrl(false);
  }, [imageUrl, source]);

  const imageSource = source ?? resolveExerciseImageSource(imageUrl, {
    thumbnail: !useOriginalUrl,
  });

  if (!imageSource) {
    return (
      <View
        style={[
          styles.thumbnail,
          styles.imagePlaceholder,
          { width: size, height: size },
        ]}
        accessibilityLabel={`Sin imagen para ${name}`}
      >
        <Dumbbell size={Math.round(size * 0.42)} color="#94a3b8" />
      </View>
    );
  }

  return (
    <Image
      source={imageSource}
      style={[styles.thumbnail, { width: size, height: size }]}
      resizeMode="cover"
      resizeMethod="resize"
      fadeDuration={0}
      onError={() => {
        if (!source && imageUrl && /^https?:\/\//i.test(imageUrl)) {
          setUseOriginalUrl(true);
        }
      }}
      accessibilityLabel={`Imagen de ${name}`}
    />
  );
}

type ExerciseDetailModalProps = {
  visible: boolean;
  exercise: ExerciseVisualData | null;
  onClose: () => void;
  onAdd?: () => void;
  isAdded?: boolean;
  imageSource?: ImageSourcePropType | null;
};

const getLatestWeight = (rows: unknown[]) => {
  for (const row of rows) {
    const record = row as {
      peso_kg?: number | null;
      series_realizadas?: Array<{ peso_kg?: number | null }> | null;
    };

    if (typeof record.peso_kg === 'number') return record.peso_kg;

    const series = Array.isArray(record.series_realizadas)
      ? [...record.series_realizadas].reverse()
      : [];
    const weightedSet = series.find(
      (set) => typeof set?.peso_kg === 'number'
    );
    if (typeof weightedSet?.peso_kg === 'number') return weightedSet.peso_kg;
  }

  return null;
};

export function ExerciseDetailModal({
  visible,
  exercise,
  onClose,
  onAdd,
  isAdded = false,
  imageSource,
}: ExerciseDetailModalProps) {
  const [lastWeight, setLastWeight] = useState<number | null>(null);
  const [loadingWeight, setLoadingWeight] = useState(false);

  useEffect(() => {
    if (!visible || !exercise) return;

    let cancelled = false;
    setLoadingWeight(true);
    setLastWeight(null);

    void supabase
      .from('ejercicios_realizados')
      .select('peso_kg, series_realizadas, ejercicio_nombre, created_at')
      .eq('ejercicio_nombre', exercise.name)
      .order('created_at', { ascending: false })
      .limit(12)
      .then(({ data }) => {
        if (!cancelled) {
          setLastWeight(getLatestWeight(data ?? []));
          setLoadingWeight(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [exercise, visible]);

  if (!exercise) return null;

  const detailSource =
    imageSource ??
    resolveExerciseImageSource(
      exercise.detailImageUrl || exercise.thumbnailUrl,
      { thumbnail: false }
    );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
          <ScrollView
            contentContainerStyle={styles.sheetContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.heroContainer}>
              {detailSource ? (
                <Image source={detailSource} style={styles.heroImage} resizeMode="cover" />
              ) : (
                <View style={[styles.heroImage, styles.imagePlaceholder]}>
                  <Dumbbell size={48} color="#94a3b8" />
                </View>
              )}
              <TouchableOpacity
                style={styles.closeButton}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Cerrar detalle del ejercicio"
              >
                <X size={22} color="#111827" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalTitle}>{exercise.name}</Text>
            <View style={styles.tagsRow}>
              <View style={styles.tag}>
                <Text style={styles.tagText}>{exercise.muscleGroup}</Text>
              </View>
              <View style={styles.tag}>
                <Text style={styles.tagText}>{exercise.equipmentType}</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <Stat label="Series" value={String(exercise.suggestedSets)} />
              <Stat label="Reps" value={exercise.suggestedReps} />
              <Stat
                label="Último peso"
                value={
                  loadingWeight
                    ? '...'
                    : lastWeight === null
                      ? 'Sin registro'
                      : `${lastWeight} kg`
                }
                loading={loadingWeight}
              />
            </View>

            <View style={styles.techniqueCard}>
              <Text style={styles.sectionTitle}>Cómo hacerlo</Text>
              <Text style={styles.techniqueText}>{exercise.technique}</Text>
            </View>

            {onAdd ? (
              <TouchableOpacity
                style={[styles.addButton, isAdded && styles.addButtonSelected]}
                onPress={onAdd}
                activeOpacity={0.85}
              >
                <Plus size={20} color="#fff" strokeWidth={2.5} />
                <Text style={styles.addButtonText}>
                  {isAdded ? 'Quitar de la rutina' : 'Agregar a la rutina'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Stat({
  label,
  value,
  loading,
}: {
  label: string;
  value: string;
  loading?: boolean;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      {loading ? (
        <ActivityIndicator size="small" color="#2563eb" />
      ) : (
        <Text style={styles.statValue} numberOfLines={2}>
          {value}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  thumbnail: {
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eef2f7',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#f9fafb',
    overflow: 'hidden',
  },
  sheetContent: {
    paddingBottom: 32,
  },
  heroContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#e5e7eb',
  },
  closeButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
  },
  modalTitle: {
    marginTop: 20,
    paddingHorizontal: 20,
    color: '#111827',
    fontSize: 24,
    fontWeight: '700',
  },
  tagsRow: {
    paddingHorizontal: 20,
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#dbeafe',
  },
  tagText: {
    color: '#1d4ed8',
    fontSize: 12,
    fontWeight: '600',
  },
  statsRow: {
    marginTop: 18,
    paddingHorizontal: 20,
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    minHeight: 76,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    color: '#6b7280',
    fontSize: 11,
    textAlign: 'center',
  },
  statValue: {
    marginTop: 5,
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  techniqueCard: {
    marginHorizontal: 20,
    marginTop: 18,
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  sectionTitle: {
    color: '#111827',
    fontSize: 17,
    fontWeight: '700',
  },
  techniqueText: {
    marginTop: 8,
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 21,
  },
  addButton: {
    minHeight: 54,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 12,
    backgroundColor: '#317bd6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addButtonSelected: {
    backgroundColor: '#64748b',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
