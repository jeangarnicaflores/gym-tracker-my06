import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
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
import {
  BicepsFlexed,
  ChevronLeft,
  ChevronsUp,
  Dumbbell,
  Footprints,
  Hand,
  Layers,
  Target,
  Trophy,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { CoachEntryButton } from '@/components/CoachEntryButton';
import { Medal } from '@/components/Medal';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { formatWeight } from '@/lib/workoutTracking';
import {
  ACHIEVEMENT_ALBUMS,
  computeAchievementProgress,
  type AchievementAlbum,
  type AchievementAlbumId,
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

  const albums = useMemo<AlbumWithProgress[]>(() => {
    const byId = new Map(
      progress.map((item) => [item.achievement.exerciseId, item])
    );
    return ACHIEVEMENT_ALBUMS.map((album) => {
      const items = album.exerciseIds
        .map((exerciseId) => byId.get(exerciseId))
        .filter((item): item is ExerciseProgress => item !== undefined);
      return {
        ...album,
        items,
        unlocked: items.reduce((total, item) => total + item.unlockedCount, 0),
        total: items.length * MEDAL_TIERS.length,
      };
    });
  }, [progress]);

  const [openAlbumId, setOpenAlbumId] = useState<AchievementAlbumId | null>(null);
  const openAlbum = albums.find((album) => album.id === openAlbumId) ?? null;

  // El boton atras de Android vuelve a la grilla de albumes.
  useEffect(() => {
    if (!openAlbumId) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpenAlbumId(null);
      return true;
    });
    return () => subscription.remove();
  }, [openAlbumId]);

  // Al salir de la pestaña se vuelve a la grilla.
  useFocusEffect(
    useCallback(() => () => setOpenAlbumId(null), [])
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
        // Cambiar de vista vuelve el scroll arriba.
        key={openAlbumId ?? 'albums'}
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
        {openAlbum ? (
          <AlbumDetail
            album={openAlbum}
            medalSize={medalSize}
            onBack={() => setOpenAlbumId(null)}
            onSelectMedal={(item, tierIndex) =>
              setSelected({ progress: item, tierIndex })
            }
          />
        ) : (
        <>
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
          {user?.sexo ? '' : ' (configura tu sexo en Mi cuenta)'}. Toca un
          álbum para ver sus medallas.
        </Text>

        <View style={styles.albumGrid}>
          {albums.map((album) => (
            <AlbumCard
              key={album.id}
              album={album}
              onPress={() => setOpenAlbumId(album.id)}
            />
          ))}
        </View>
        </>
        )}
      </ScrollView>

      <MedalDetailModal selected={selected} onClose={() => setSelected(null)} />
    </SafeAreaView>
  );
}

type AlbumWithProgress = AchievementAlbum & {
  items: ExerciseProgress[];
  unlocked: number;
  total: number;
};

const ALBUM_ICONS: Record<AchievementAlbumId, LucideIcon> = {
  pecho: Dumbbell,
  hombros: ChevronsUp,
  triceps: Zap,
  espalda: Layers,
  biceps: BicepsFlexed,
  antebrazo: Hand,
  piernas: Footprints,
  abdomen: Target,
};

/** Ejercicio del album con la medalla mas alta (para la portada). */
const getBestItem = (items: ExerciseProgress[]) =>
  items.reduce<ExerciseProgress | null>(
    (best, item) =>
      item.unlockedCount > (best?.unlockedCount ?? 0) ? item : best,
    null
  );

function AlbumCard({
  album,
  onPress,
}: {
  album: AlbumWithProgress;
  onPress: () => void;
}) {
  const Icon = ALBUM_ICONS[album.id];
  const best = getBestItem(album.items);
  const bestTier = best ? MEDAL_TIERS[best.unlockedCount - 1] : null;
  const ratio = album.total > 0 ? album.unlocked / album.total : 0;

  return (
    <Pressable
      style={({ pressed }) => [styles.albumCard, pressed && styles.albumPressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Álbum ${album.title}: ${album.unlocked} de ${album.total} medallas`}
    >
      <View style={[styles.albumCover, { backgroundColor: album.color }]}>
        <View style={styles.albumIconCircle}>
          <Icon size={22} color={album.color} strokeWidth={2.4} />
        </View>
        {best && bestTier ? (
          <View style={styles.albumBestMedal}>
            <Medal
              exerciseId={best.achievement.exerciseId}
              groupId={best.achievement.groupId}
              tierId={bestTier.id}
              unlocked
              size={40}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.albumBody}>
        <Text style={styles.albumTitle} numberOfLines={1}>
          {album.title}
        </Text>
        <Text style={styles.albumMeta}>
          {album.items.length} ejercicio{album.items.length === 1 ? '' : 's'}
        </Text>

        <View style={styles.albumBar}>
          <View
            style={[
              styles.albumBarFill,
              { width: `${ratio * 100}%`, backgroundColor: album.color },
            ]}
          />
        </View>

        <View style={styles.albumFooter}>
          <Text style={styles.albumCount}>
            {album.unlocked}
            <Text style={styles.albumCountTotal}> / {album.total}</Text>
          </Text>
          <Text
            style={[
              styles.albumBestLabel,
              bestTier && { color: TIER_TEXT_COLORS[bestTier.id] },
            ]}
            numberOfLines={1}
          >
            {bestTier ? bestTier.label : 'Sin medallas'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function AlbumDetail({
  album,
  medalSize,
  onBack,
  onSelectMedal,
}: {
  album: AlbumWithProgress;
  medalSize: number;
  onBack: () => void;
  onSelectMedal: (item: ExerciseProgress, tierIndex: number) => void;
}) {
  const Icon = ALBUM_ICONS[album.id];

  return (
    <View>
      <TouchableOpacity
        style={styles.backButton}
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Volver a los álbumes"
      >
        <ChevronLeft size={20} color="#2563eb" />
        <Text style={styles.backText}>Álbumes</Text>
      </TouchableOpacity>

      <View style={[styles.albumHeader, { backgroundColor: album.color }]}>
        <View style={styles.albumIconCircle}>
          <Icon size={22} color={album.color} strokeWidth={2.4} />
        </View>
        <View style={styles.albumHeaderText}>
          <Text style={styles.albumHeaderTitle}>{album.title}</Text>
          <Text style={styles.albumHeaderMeta}>
            {album.unlocked} de {album.total} medallas · {album.items.length}{' '}
            ejercicio{album.items.length === 1 ? '' : 's'}
          </Text>
        </View>
      </View>

      {album.items.map((item) => (
        <ExerciseCard
          key={item.achievement.exerciseId}
          progress={item}
          medalSize={medalSize}
          onSelectMedal={(tierIndex) => onSelectMedal(item, tierIndex)}
        />
      ))}
    </View>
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
  albumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginTop: 16,
  },
  albumCard: {
    width: '48.5%',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
  },
  albumPressed: {
    opacity: 0.85,
  },
  albumCover: {
    height: 74,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  albumIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumBestMedal: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 26,
    padding: 3,
  },
  albumBody: {
    padding: 12,
  },
  albumTitle: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  albumMeta: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 1,
  },
  albumBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e5e7eb',
    marginTop: 10,
    overflow: 'hidden',
  },
  albumBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  albumFooter: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 6,
  },
  albumCount: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '800',
  },
  albumCountTotal: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '700',
  },
  albumBestLabel: {
    flexShrink: 1,
    color: '#9ca3af',
    fontSize: 11,
    fontWeight: '700',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    paddingVertical: 6,
    paddingRight: 10,
    marginBottom: 8,
  },
  backText: {
    color: '#2563eb',
    fontSize: 15,
    fontWeight: '700',
  },
  albumHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  albumHeaderText: {
    flex: 1,
  },
  albumHeaderTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  albumHeaderMeta: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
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
