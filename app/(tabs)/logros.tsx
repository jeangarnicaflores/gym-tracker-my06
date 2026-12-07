import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Trophy, X } from 'lucide-react-native';
import { CoachEntryButton } from '@/components/CoachEntryButton';
import { Medal } from '@/components/Medal';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { EXERCISE_CATALOG } from '@/lib/exerciseCatalog';
import { formatWeight } from '@/lib/workoutTracking';
import {
  computeAchievementProgress,
  getStandardsSex,
  MEDAL_TIERS,
  TOTAL_MEDALS,
  weightForOneRepMax,
  type ExerciseLogForAchievements,
  type ExerciseProgress,
} from '@/lib/achievements';

const PAGE_SIZE = 1000;

const TIER_TEXT_COLORS = {
  bronce: '#b45309',
  plata: '#64748b',
  oro: '#ca8a04',
  platino: '#0369a1',
  diamante: '#7c3aed',
} as const;

type SelectedMedal = {
  progress: ExerciseProgress;
  tierIndex: number;
};

// Lee todo el historial propio (RLS) en paginas para no cortar en 1000 filas.
const loadExerciseLogs = async () => {
  const logs: ExerciseLogForAchievements[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('ejercicios_realizados')
      .select('peso_kg, series_realizadas, created_at, ejercicios(nombre, catalog_key)')
      .order('created_at', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;

    const rows = (data ?? []) as unknown as ExerciseLogForAchievements[];
    logs.push(...rows);

    if (rows.length < PAGE_SIZE) break;
  }

  return logs;
};

const formatUnlockDate = (value: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function LogrosScreen() {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const [logs, setLogs] = useState<ExerciseLogForAchievements[]>([]);
  const standardsSex = getStandardsSex(user?.sexo);
  const progress = useMemo(
    () => computeAchievementProgress(logs, standardsSex),
    [logs, standardsSex]
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<SelectedMedal | null>(null);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLogs(await loadExerciseLogs());
      setError('');
    } catch (loadError) {
      console.error('No se pudieron cargar los logros:', loadError);
      setError('No se pudieron cargar tus logros. Desliza hacia abajo para reintentar.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  // Recalcula cada vez que se entra a la pestaña, para reflejar nuevos récords.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const unlockedTotal = progress.reduce(
    (total, item) => total + item.unlockedCount,
    0
  );
  const unlockedByTier = MEDAL_TIERS.map(
    (_, tierIndex) =>
      progress.filter((item) => item.unlockedCount > tierIndex).length
  );

  const groups = useMemo(
    () =>
      EXERCISE_CATALOG.map((group) => ({
        ...group,
        items: progress.filter(
          (item) => item.achievement.groupId === group.id
        ),
      })),
    [progress]
  );

  // Medallas del tamaño justo para que entren 5 por fila en cualquier pantalla.
  const cardInnerWidth = Math.min(width, 560) - 32 - 28;
  const medalSize = Math.max(44, Math.min(64, (cardInnerWidth - 4 * 6) / 5));

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Logros</Text>
        <CoachEntryButton />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor="#3b82f6"
          />
        }
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={styles.trophyCircle}>
              <Trophy size={28} color="#fcd34d" strokeWidth={2.2} />
            </View>
            <View style={styles.summaryTextBlock}>
              <Text style={styles.summaryLabel}>Colección de medallas</Text>
              <Text style={styles.summaryCount}>
                {unlockedTotal}
                <Text style={styles.summaryTotal}> / {TOTAL_MEDALS}</Text>
              </Text>
            </View>
            {loading ? <ActivityIndicator color="#fff" /> : null}
          </View>

          <View style={styles.summaryBar}>
            <View
              style={[
                styles.summaryBarFill,
                { width: `${(unlockedTotal / TOTAL_MEDALS) * 100}%` },
              ]}
            />
          </View>

          <View style={styles.tierCounts}>
            {MEDAL_TIERS.map((tier, index) => (
              <View key={tier.id} style={styles.tierCount}>
                <Text style={styles.tierCountValue}>{unlockedByTier[index]}</Text>
                <Text style={styles.tierCountLabel}>{tier.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Text style={styles.helper}>
          Los kilos son la repetición máxima (1RM). Calculamos tu 1RM estimado
          con el peso y las repeticiones de cada serie, así que no necesitas
          hacer una sola repetición al máximo. Niveles según los estándares de
          Strength Level para{' '}
          {standardsSex === 'mujer' ? 'mujeres' : 'hombres'}
          {user?.sexo ? '' : ' (configura tu sexo en Mi cuenta)'}. Toca una
          medalla para ver el detalle.
        </Text>

        {groups.map((group) => (
          <View key={group.id} style={styles.group}>
            <View style={styles.groupHeader}>
              <View style={[styles.groupDot, { backgroundColor: group.color }]} />
              <Text style={styles.groupTitle}>{group.title}</Text>
            </View>

            {group.items.map((item) => (
              <ExerciseCard
                key={item.achievement.exerciseId}
                progress={item}
                medalSize={medalSize}
                onSelectMedal={(tierIndex) =>
                  setSelected({ progress: item, tierIndex })
                }
              />
            ))}
          </View>
        ))}
      </ScrollView>

      <MedalDetailModal selected={selected} onClose={() => setSelected(null)} />
    </SafeAreaView>
  );
}

function ExerciseCard({
  progress,
  medalSize,
  onSelectMedal,
}: {
  progress: ExerciseProgress;
  medalSize: number;
  onSelectMedal: (tierIndex: number) => void;
}) {
  const { achievement, thresholds, best, unlockedCount } = progress;
  const recordKg = best?.oneRepMax ?? null;
  const complete = unlockedCount === MEDAL_TIERS.length;
  const nextTier = complete ? null : MEDAL_TIERS[unlockedCount];
  const nextThreshold = complete ? null : thresholds[unlockedCount];
  const previousThreshold =
    unlockedCount === 0 ? 0 : thresholds[unlockedCount - 1];
  const barProgress =
    nextThreshold === null
      ? 1
      : Math.max(
          0,
          Math.min(
            1,
            ((recordKg ?? 0) - previousThreshold) /
              (nextThreshold - previousThreshold)
          )
        );

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {achievement.name}
        </Text>
        <View style={styles.cardRecordBlock}>
          <Text style={styles.cardRecord}>
            {best ? `1RM ≈ ${formatWeight(best.oneRepMax)}` : 'Sin registros'}
          </Text>
          {best ? (
            <Text style={styles.cardBestSet}>
              Mejor serie: {formatWeight(best.pesoKg)}
              {best.reps ? ` × ${best.reps}` : ''}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.medalsRow}>
        {MEDAL_TIERS.map((tier, index) => {
          const unlocked = index < unlockedCount;
          return (
            <TouchableOpacity
              key={tier.id}
              style={styles.medalCell}
              onPress={() => onSelectMedal(index)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`${achievement.name}, ${tier.label}, ${
                thresholds[index]
              } kg, ${unlocked ? 'desbloqueada' : 'bloqueada'}`}
            >
              <Medal
                exerciseId={achievement.exerciseId}
                groupId={achievement.groupId}
                tierId={tier.id}
                unlocked={unlocked}
                size={medalSize}
              />
              <Text
                style={[
                  styles.medalKg,
                  unlocked && { color: TIER_TEXT_COLORS[tier.id] },
                ]}
              >
                {thresholds[index]} kg
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${barProgress * 100}%`,
              backgroundColor: complete ? '#7c3aed' : '#3b82f6',
            },
          ]}
        />
      </View>
      <Text style={styles.progressText}>
        {complete
          ? '¡Colección completa! 💎'
          : `Siguiente: ${nextTier?.label} · faltan ${formatWeight(
              Math.max(0, (nextThreshold ?? 0) - (recordKg ?? 0))
            )}`}
      </Text>
    </View>
  );
}

function MedalDetailModal({
  selected,
  onClose,
}: {
  selected: SelectedMedal | null;
  onClose: () => void;
}) {
  if (!selected) return null;

  const { progress, tierIndex } = selected;
  const tier = MEDAL_TIERS[tierIndex];
  const threshold = progress.thresholds[tierIndex];
  const unlocked = tierIndex < progress.unlockedCount;
  const unlockedDate = formatUnlockDate(progress.unlockedAt[tierIndex]);
  const recordKg = progress.best?.oneRepMax ?? null;
  const remaining = Math.max(0, threshold - (recordKg ?? 0));

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalCard} onPress={() => {}}>
          <TouchableOpacity
            style={styles.modalClose}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <X size={20} color="#6b7280" />
          </TouchableOpacity>

          <Medal
            exerciseId={progress.achievement.exerciseId}
            groupId={progress.achievement.groupId}
            tierId={tier.id}
            unlocked={unlocked}
            size={128}
          />

          <Text style={[styles.modalTier, { color: TIER_TEXT_COLORS[tier.id] }]}>
            {tier.label}
          </Text>
          <Text style={styles.modalTitle}>{progress.achievement.name}</Text>
          <Text style={styles.modalGoal}>1RM estimado de {threshold} kg</Text>
          <Text style={styles.modalExample}>
            Por ejemplo: ~{weightForOneRepMax(threshold, 10)} kg × 10 o ~
            {weightForOneRepMax(threshold, 5)} kg × 5
          </Text>
          <Text style={styles.modalDescription}>{tier.description}</Text>

          <View style={[styles.modalStatus, unlocked ? styles.statusDone : styles.statusPending]}>
            <Text style={[styles.modalStatusText, unlocked ? styles.statusDoneText : styles.statusPendingText]}>
              {unlocked
                ? unlockedDate
                  ? `Desbloqueada el ${unlockedDate}`
                  : 'Desbloqueada'
                : recordKg === null
                  ? 'Aún no registras este ejercicio'
                  : `Te faltan ${formatWeight(remaining)} de 1RM (tu 1RM ≈ ${formatWeight(recordKg)})`}
            </Text>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    color: '#111827',
    fontSize: 26,
    fontWeight: '700',
  },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: 16,
    paddingBottom: 32,
  },
  summaryCard: {
    backgroundColor: '#111827',
    borderRadius: 18,
    padding: 18,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  trophyCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  summaryTextBlock: {
    flex: 1,
  },
  summaryLabel: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '600',
  },
  summaryCount: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
  },
  summaryTotal: {
    color: '#6b7280',
    fontSize: 18,
    fontWeight: '700',
  },
  summaryBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#374151',
    marginTop: 14,
    overflow: 'hidden',
  },
  summaryBarFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#fbbf24',
  },
  tierCounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  tierCount: {
    alignItems: 'center',
    flex: 1,
  },
  tierCountValue: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  tierCountLabel: {
    color: '#9ca3af',
    fontSize: 11,
    marginTop: 2,
  },
  error: {
    color: '#ef4444',
    fontSize: 14,
    marginTop: 12,
  },
  helper: {
    color: '#6b7280',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 14,
  },
  group: {
    marginTop: 20,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  groupDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  groupTitle: {
    color: '#111827',
    fontSize: 17,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  cardTitle: {
    flex: 1,
    color: '#111827',
    fontSize: 15,
    fontWeight: '700',
  },
  cardRecordBlock: {
    alignItems: 'flex-end',
  },
  cardBestSet: {
    color: '#9ca3af',
    fontSize: 11,
    marginTop: 2,
  },
  cardRecord: {
    color: '#2563eb',
    fontSize: 13,
    fontWeight: '700',
  },
  medalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  medalCell: {
    alignItems: 'center',
  },
  medalKg: {
    color: '#9ca3af',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e5e7eb',
    marginTop: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 20,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 22,
  },
  modalClose: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 6,
  },
  modalTier: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  modalTitle: {
    marginTop: 4,
    color: '#111827',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalGoal: {
    marginTop: 6,
    color: '#6b7280',
    fontSize: 14,
  },
  modalExample: {
    marginTop: 4,
    color: '#9ca3af',
    fontSize: 13,
    textAlign: 'center',
  },
  modalDescription: {
    marginTop: 12,
    color: '#4b5563',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  modalStatus: {
    marginTop: 16,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignSelf: 'stretch',
  },
  statusDone: {
    backgroundColor: '#ecfdf5',
  },
  statusPending: {
    backgroundColor: '#f3f4f6',
  },
  modalStatusText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  statusDoneText: {
    color: '#047857',
  },
  statusPendingText: {
    color: '#4b5563',
  },
});
