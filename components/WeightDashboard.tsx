import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Minus,
  X,
} from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { addDaysToDateString, getChileDateString } from '@/lib/chileDate';
import { WeightChart } from '@/components/WeightChart';
import {
  CHART_RANGES,
  filterLogsForRange,
  formatDeltaKg,
  formatKg,
  formatLongDate,
  formatShortDate,
  getDeltaTone,
  getWeightGoalLabel,
  isWeightGoal,
  MAX_WEIGHT_KG,
  MIN_WEIGHT_KG,
  parseWeightKg,
  sortWeightLogs,
  summarizeWeightLogs,
  WEIGHT_CHECK_INTERVAL_DAYS,
  WEIGHT_GOALS,
  type ChartRange,
  type DeltaTone,
  type WeightGoal,
  type WeightLog,
} from '@/lib/weightTracking';

const COLORS = {
  primary: '#2B75F6',
  primarySoft: '#EAF2FF',
  border: '#E2E8F0',
  text: '#0F172A',
  muted: '#64748B',
  good: '#16A34A',
  goodSoft: '#DCFCE7',
  bad: '#D97706',
  badSoft: '#FEF3C7',
  neutral: '#64748B',
  neutralSoft: '#F1F5F9',
};

const TONE_STYLES: Record<DeltaTone, { color: string; soft: string }> = {
  good: { color: COLORS.good, soft: COLORS.goodSoft },
  bad: { color: COLORS.bad, soft: COLORS.badSoft },
  neutral: { color: COLORS.neutral, soft: COLORS.neutralSoft },
};

/** Cuanto se puede retroceder la fecha de un pesaje. */
const MAX_DAYS_BACK = 365;
const HISTORY_SIZE = 4;

type WeightDashboardProps = {
  userId: string;
  goal: WeightGoal | null;
  /** Peso del perfil (registro inicial) para el estado vacio. */
  profileWeight: number | null;
  onGoalChange: (goal: WeightGoal) => void;
  /** Se llama tras guardar un pesaje con el peso actual (el mas reciente). */
  onWeightSaved: (latestWeightKg: number) => void;
};

const isMissingTableError = (error: { code?: string; message?: string }) =>
  error.code === 'PGRST205' ||
  error.code === '42P01' ||
  /weight_logs/.test(error.message ?? '');

export function WeightDashboard({
  userId,
  goal,
  profileWeight,
  onGoalChange,
  onWeightSaved,
}: WeightDashboardProps) {
  const [logs, setLogs] = useState<WeightLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupMissing, setSetupMissing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [range, setRange] = useState<ChartRange>('month');
  const [sheetVisible, setSheetVisible] = useState(false);
  const [goalPickerVisible, setGoalPickerVisible] = useState(false);
  const today = getChileDateString();

  const loadLogs = useCallback(async () => {
    const { data, error } = await supabase
      .from('weight_logs')
      .select('id, weight_kg, recorded_at, note, created_at')
      .eq('user_id', userId)
      .order('recorded_at', { ascending: true })
      .order('created_at', { ascending: true })
      .limit(1000);

    if (error) {
      if (isMissingTableError(error)) {
        setSetupMissing(true);
      } else {
        console.error('No se pudieron cargar los pesajes:', error);
        setLoadError('No se pudieron cargar tus pesajes.');
      }
      setLoading(false);
      return [];
    }

    const nextLogs = (data ?? []).map((row) => ({
      ...row,
      weight_kg: Number(row.weight_kg),
    })) as WeightLog[];
    setLogs(nextLogs);
    setSetupMissing(false);
    setLoadError('');
    setLoading(false);
    return nextLogs;
  }, [userId]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const summary = useMemo(() => summarizeWeightLogs(logs, today), [logs, today]);
  const chartLogs = useMemo(
    () => filterLogsForRange(logs, range, today),
    [logs, range, today]
  );
  const recentLogs = useMemo(() => {
    const sorted = sortWeightLogs(logs);
    return sorted
      .map((log, index) => ({
        log,
        delta: index > 0 ? log.weight_kg - sorted[index - 1].weight_kg : null,
      }))
      .slice(-HISTORY_SIZE)
      .reverse();
  }, [logs]);

  const handleSaved = async () => {
    setSheetVisible(false);
    const nextLogs = await loadLogs();
    const latest = sortWeightLogs(nextLogs).pop();
    if (latest) onWeightSaved(latest.weight_kg);
  };

  if (loading) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  if (setupMissing) {
    return (
      <View style={[styles.card, styles.noticeCard]}>
        <Text style={styles.noticeTitle}>Control de peso no disponible</Text>
        <Text style={styles.noticeText}>
          Falta activar el registro de pesajes en la base de datos. Aplica la
          migración create_weight_logs en Supabase y vuelve a abrir esta
          pantalla.
        </Text>
      </View>
    );
  }

  return (
    <View>
      {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}

      {/* A. Recordatorio quincenal */}
      {summary.checkDue ? (
        <View style={[styles.card, styles.dueBanner]}>
          <View style={styles.dueIcon}>
            <Gauge size={24} color="#fff" strokeWidth={2.3} />
          </View>
          <View style={styles.dueText}>
            <Text style={styles.dueTitle}>
              {summary.latest ? 'Hoy toca pesaje quincenal' : 'Registra tu primer pesaje'}
            </Text>
            <Text style={styles.dueSubtitle}>
              Cada {WEIGHT_CHECK_INTERVAL_DAYS} días para ver tu progreso real
            </Text>
          </View>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setSheetVisible(true)}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>Registrar peso</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.card, styles.upToDate]}>
          <View style={styles.upToDateRow}>
            <Text style={styles.upToDateText}>
              Próximo pesaje en{' '}
              <Text style={styles.upToDateStrong}>
                {summary.daysUntilNext} {summary.daysUntilNext === 1 ? 'día' : 'días'}
              </Text>
            </Text>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setSheetVisible(true)}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryButtonText}>Registrar ahora</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.trackFill,
                {
                  width: `${
                    ((summary.daysSinceLast ?? 0) / WEIGHT_CHECK_INTERVAL_DAYS) * 100
                  }%`,
                },
              ]}
            />
          </View>
        </View>
      )}

      {/* B. Control de peso */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Control de peso</Text>
        <View style={styles.statsRow}>
          <DeltaStat label="Este mes" delta={summary.monthDelta} goal={goal} />
          <View style={styles.statDivider} />
          <DeltaStat label="Última quincena" delta={summary.lastDelta} goal={goal} />
          <View style={styles.statDivider} />
          <TouchableOpacity
            style={styles.stat}
            onPress={() => setGoalPickerVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={`Objetivo: ${getWeightGoalLabel(goal)}. Toca para cambiar`}
          >
            <Text style={styles.statLabel}>Objetivo</Text>
            <View style={styles.goalValueRow}>
              <Text style={[styles.statValue, !goal && styles.goalPlaceholder]}>
                {getWeightGoalLabel(goal)}
              </Text>
              <View style={styles.goalChevron}>
                <ChevronDown size={14} color={COLORS.text} />
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* C. Evolucion de peso */}
      <View style={styles.card}>
        <View style={styles.chartHeader}>
          <Text style={styles.cardTitle}>Evolución de peso</Text>
          <View style={styles.pills}>
            {CHART_RANGES.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.pill, range === item.id && styles.pillActive]}
                onPress={() => setRange(item.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: range === item.id }}
              >
                <Text style={[styles.pillText, range === item.id && styles.pillTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {chartLogs.length > 0 ? (
          <>
            <WeightChart logs={chartLogs} today={today} />
            <Text style={styles.chartHint}>Toca un punto para ver el detalle.</Text>
          </>
        ) : (
          <View style={styles.emptyChart}>
            <Text style={styles.emptyTitle}>
              {logs.length > 0 ? 'Sin pesajes en este período' : 'Aún no hay pesajes'}
            </Text>
            <Text style={styles.emptyText}>
              {logs.length > 0
                ? 'Prueba con un rango más amplio.'
                : profileWeight
                  ? `Tu peso inicial es ${formatKg(profileWeight)}. Registra un pesaje cada ${WEIGHT_CHECK_INTERVAL_DAYS} días para ver tu evolución.`
                  : `Registra un pesaje cada ${WEIGHT_CHECK_INTERVAL_DAYS} días para ver tu evolución.`}
            </Text>
          </View>
        )}

        {/* D. Mini historial y cierre de mes */}
        {recentLogs.length > 0 ? (
          <View style={styles.history}>
            <Text style={styles.historyTitle}>Últimos pesajes</Text>
            {recentLogs.map(({ log, delta }) => {
              const tone = TONE_STYLES[getDeltaTone(delta, goal)];
              return (
                <View key={log.id} style={styles.historyRow}>
                  <View style={styles.historyDateBlock}>
                    <Text style={styles.historyDate}>
                      {log.recorded_at === today ? 'Hoy' : formatShortDate(log.recorded_at)}
                    </Text>
                    {log.note ? (
                      <Text style={styles.historyNote} numberOfLines={1}>
                        {log.note}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={styles.historyWeight}>{formatKg(log.weight_kg)}</Text>
                  <Text style={[styles.historyDelta, { color: tone.color }]}>
                    {delta === null ? 'Inicial' : formatDeltaKg(delta)}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {summary.previousMonth ? (
          <View style={styles.monthPill}>
            <Text style={styles.monthPillText}>
              Resumen de {summary.previousMonth.monthLabel}:{' '}
              {summary.previousMonth.delta === null
                ? ''
                : `${formatDeltaKg(summary.previousMonth.delta)} en `}
              {summary.previousMonth.count}{' '}
              {summary.previousMonth.count === 1 ? 'pesaje' : 'pesajes'}
            </Text>
          </View>
        ) : null}
      </View>

      <RegisterWeightSheet
        visible={sheetVisible}
        today={today}
        initialWeight={summary.latest?.weight_kg ?? profileWeight}
        onClose={() => setSheetVisible(false)}
        onSaved={handleSaved}
      />

      <GoalPicker
        visible={goalPickerVisible}
        goal={goal}
        onClose={() => setGoalPickerVisible(false)}
        onSelect={(nextGoal) => {
          setGoalPickerVisible(false);
          onGoalChange(nextGoal);
        }}
      />
    </View>
  );
}

function DeltaStat({
  label,
  delta,
  goal,
}: {
  label: string;
  delta: number | null;
  goal: WeightGoal | null;
}) {
  const tone = TONE_STYLES[getDeltaTone(delta, goal)];
  const rounded = delta === null ? null : Math.round(delta * 10) / 10;
  const Icon = rounded === null || rounded === 0 ? Minus : rounded < 0 ? ArrowDown : ArrowUp;

  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
      {rounded === null ? (
        <Text style={[styles.statValue, styles.statEmpty]}>—</Text>
      ) : (
        <View style={styles.deltaRow}>
          <Text style={[styles.statValue, { color: tone.color }]}>
            {formatDeltaKg(rounded)}
          </Text>
          <View style={[styles.deltaIcon, { backgroundColor: tone.soft }]}>
            <Icon size={12} color={tone.color} strokeWidth={2.6} />
          </View>
        </View>
      )}
    </View>
  );
}

function RegisterWeightSheet({
  visible,
  today,
  initialWeight,
  onClose,
  onSaved,
}: {
  visible: boolean;
  today: string;
  initialWeight: number | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setWeight('');
      setDate(today);
      setNote('');
      setError('');
    }
  }, [visible, today]);

  const minDate = addDaysToDateString(today, -MAX_DAYS_BACK);

  const handleSave = async () => {
    const weightKg = parseWeightKg(weight);
    if (weightKg === null) {
      setError(`Ingresa un peso entre ${MIN_WEIGHT_KG} y ${MAX_WEIGHT_KG} kg (ej: 116.5).`);
      return;
    }

    setSaving(true);
    setError('');
    const { error: insertError } = await supabase.from('weight_logs').insert({
      weight_kg: weightKg,
      recorded_at: date,
      note: note.trim() || null,
    });
    setSaving(false);

    if (insertError) {
      console.error('No se pudo guardar el pesaje:', insertError);
      setError('No se pudo guardar el pesaje. Intenta nuevamente.');
      return;
    }

    onSaved();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.sheetBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={styles.sheetDismissArea} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Registrar peso</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Cerrar" style={styles.closeButton}>
              <X size={20} color={COLORS.muted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.fieldLabel}>Peso (kg)</Text>
          <View style={styles.weightInputRow}>
            <TextInput
              style={styles.weightInput}
              value={weight}
              onChangeText={(value) =>
                setWeight(value.replace(/[^0-9.,]/g, '').slice(0, 6))
              }
              placeholder={initialWeight ? String(initialWeight) : '116.5'}
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
              autoFocus
              accessibilityLabel="Peso en kilos"
            />
            <Text style={styles.weightUnit}>kg</Text>
          </View>

          <Text style={styles.fieldLabel}>Fecha</Text>
          <View style={styles.dateRow}>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setDate((current) => addDaysToDateString(current, -1))}
              disabled={date <= minDate}
              accessibilityLabel="Día anterior"
            >
              <ChevronLeft size={20} color={date <= minDate ? '#CBD5E1' : COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.dateText}>
              {date === today ? `Hoy · ${formatShortDate(date)}` : formatLongDate(date)}
            </Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setDate((current) => addDaysToDateString(current, 1))}
              disabled={date >= today}
              accessibilityLabel="Día siguiente"
            >
              <ChevronRight size={20} color={date >= today ? '#CBD5E1' : COLORS.text} />
            </TouchableOpacity>
          </View>

          <Text style={styles.fieldLabel}>Nota (opcional)</Text>
          <TextInput
            style={styles.noteInput}
            value={note}
            onChangeText={setNote}
            placeholder="Ej: En ayunas"
            placeholderTextColor="#94A3B8"
            maxLength={60}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={() => void handleSave()}
            disabled={saving}
            accessibilityRole="button"
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Guardar pesaje</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function GoalPicker({
  visible,
  goal,
  onClose,
  onSelect,
}: {
  visible: boolean;
  goal: WeightGoal | null;
  onClose: () => void;
  onSelect: (goal: WeightGoal) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.pickerBackdrop} onPress={onClose}>
        <View style={styles.picker}>
          <Text style={styles.pickerTitle}>Tu objetivo</Text>
          {WEIGHT_GOALS.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.pickerOption, goal === item.id && styles.pickerOptionActive]}
              onPress={() => onSelect(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: goal === item.id }}
            >
              <Text style={[styles.pickerOptionText, goal === item.id && styles.pickerOptionTextActive]}>
                {item.label} peso
              </Text>
              {goal === item.id ? <Check size={18} color={COLORS.primary} /> : null}
            </TouchableOpacity>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

export const parseProfileWeightGoal = (value: unknown): WeightGoal | null =>
  isWeightGoal(value) ? value : null;

const styles = StyleSheet.create({
  loadingBox: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginTop: 12,
  },
  noticeCard: {
    backgroundColor: COLORS.badSoft,
    borderColor: '#FDE68A',
  },
  noticeTitle: {
    color: '#92400E',
    fontSize: 15,
    fontWeight: '700',
  },
  noticeText: {
    color: '#92400E',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 10,
  },
  dueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    backgroundColor: COLORS.primarySoft,
    borderColor: '#BFD7FF',
  },
  dueIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueText: {
    flex: 1,
    minWidth: 150,
  },
  dueTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  dueSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 2,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  upToDate: {
    paddingVertical: 12,
  },
  upToDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  upToDateText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 14,
  },
  upToDateStrong: {
    color: COLORS.text,
    fontWeight: '700',
  },
  secondaryButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#BFD7FF',
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.neutralSoft,
    marginTop: 10,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginTop: 12,
  },
  stat: {
    flex: 1,
  },
  statDivider: {
    width: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 10,
  },
  statLabel: {
    color: COLORS.muted,
    fontSize: 12,
  },
  statValue: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  statEmpty: {
    color: '#CBD5E1',
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deltaIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  goalValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  goalPlaceholder: {
    color: COLORS.primary,
  },
  goalChevron: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.neutralSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  pills: {
    flexDirection: 'row',
    gap: 6,
  },
  pill: {
    borderRadius: 8,
    backgroundColor: COLORS.neutralSoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  pillActive: {
    backgroundColor: COLORS.primary,
  },
  pillText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  pillTextActive: {
    color: '#fff',
  },
  chartHint: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },
  emptyChart: {
    alignItems: 'center',
    paddingVertical: 22,
    paddingHorizontal: 12,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 4,
  },
  history: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutralSoft,
    paddingTop: 10,
  },
  historyTitle: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutralSoft,
  },
  historyDateBlock: {
    flex: 1,
  },
  historyDate: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  historyNote: {
    color: '#94A3B8',
    fontSize: 11,
  },
  historyWeight: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    minWidth: 72,
    textAlign: 'right',
  },
  historyDelta: {
    fontSize: 13,
    fontWeight: '700',
    minWidth: 72,
    textAlign: 'right',
  },
  monthPill: {
    alignSelf: 'flex-start',
    marginTop: 12,
    borderRadius: 999,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  monthPillText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetDismissArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  sheetTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  closeButton: {
    padding: 6,
  },
  fieldLabel: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 6,
  },
  weightInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  weightInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    paddingVertical: 10,
  },
  weightUnit: {
    color: COLORS.muted,
    fontSize: 18,
    fontWeight: '700',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
  },
  dateButton: {
    padding: 12,
  },
  dateText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  noteInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.text,
    fontSize: 15,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 15,
    marginTop: 18,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  picker: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
  },
  pickerTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 10,
  },
  pickerOptionActive: {
    backgroundColor: COLORS.primarySoft,
  },
  pickerOptionText: {
    color: COLORS.text,
    fontSize: 15,
  },
  pickerOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});
