import { addDaysToDateString } from '@/lib/chileDate';

export type WeightGoal = 'lose' | 'maintain' | 'gain';

export type WeightLog = {
  id: string;
  weight_kg: number;
  /** Fecha del pesaje, YYYY-MM-DD (hora de Chile). */
  recorded_at: string;
  note: string | null;
  created_at: string;
};

export const WEIGHT_GOALS: { id: WeightGoal; label: string }[] = [
  { id: 'lose', label: 'Bajar' },
  { id: 'maintain', label: 'Mantener' },
  { id: 'gain', label: 'Subir' },
];

export const WEIGHT_CHECK_INTERVAL_DAYS = 14;
export const MIN_WEIGHT_KG = 20;
export const MAX_WEIGHT_KG = 350;
/** Variacion que se considera "mantener" el peso. */
export const MAINTAIN_TOLERANCE_KG = 0.5;

export const isWeightGoal = (value: unknown): value is WeightGoal =>
  value === 'lose' || value === 'maintain' || value === 'gain';

export const getWeightGoalLabel = (goal: WeightGoal | null) =>
  WEIGHT_GOALS.find((item) => item.id === goal)?.label ?? 'Definir';

/** Convierte "116,5" o "116.5" en 116.5; null si no es un peso valido. */
export const parseWeightKg = (value: string) => {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d+)?$/.test(normalized)) return null;
  const parsed = Math.round(Number(normalized) * 10) / 10;
  return parsed > MIN_WEIGHT_KG && parsed < MAX_WEIGHT_KG ? parsed : null;
};

export const formatKg = (value: number) => {
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} kg`;
};

export const formatDeltaKg = (delta: number) => {
  const rounded = Math.round(delta * 10) / 10;
  if (rounded === 0) return '0 kg';
  return `${rounded > 0 ? '+' : '-'}${Math.abs(rounded).toFixed(1)} kg`;
};

const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const parseDate = (dateString: string) => {
  const [year, month, day] = dateString.split('-').map(Number);
  return { year, month, day };
};

/** "12 Oct" */
export const formatShortDate = (dateString: string) => {
  const { month, day } = parseDate(dateString);
  return `${String(day).padStart(2, '0')} ${MONTHS_SHORT[month - 1]}`;
};

/** "12 de octubre de 2026" */
export const formatLongDate = (dateString: string) => {
  const { year, month, day } = parseDate(dateString);
  return `${day} de ${MONTHS_LONG[month - 1]} de ${year}`;
};

/** Dias enteros entre dos fechas YYYY-MM-DD (b - a). */
export const daysBetween = (a: string, b: string) => {
  const toUtc = (value: string) => {
    const { year, month, day } = parseDate(value);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
};

export const sortWeightLogs = (logs: WeightLog[]) =>
  [...logs].sort(
    (a, b) =>
      a.recorded_at.localeCompare(b.recorded_at) ||
      a.created_at.localeCompare(b.created_at)
  );

const monthStart = (dateString: string) => `${dateString.slice(0, 7)}-01`;

const previousMonthStart = (dateString: string) => {
  const { year, month } = parseDate(dateString);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  return `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`;
};

type MonthChange = { delta: number; count: number; monthLabel: string };

/*
  Variacion de un mes: ultimo pesaje del mes menos el pesaje de referencia,
  que es el ultimo del mes anterior o, si no existe, el primero del mes.
  null si el mes no tiene pesajes o solo hay uno sin referencia previa.
*/
const getMonthChange = (
  sortedLogs: WeightLog[],
  start: string,
  endExclusive: string
): MonthChange | null => {
  const monthLogs = sortedLogs.filter(
    (log) => log.recorded_at >= start && log.recorded_at < endExclusive
  );
  if (monthLogs.length === 0) return null;

  const before = sortedLogs.filter((log) => log.recorded_at < start);
  const baseline = before[before.length - 1] ?? monthLogs[0];
  const end = monthLogs[monthLogs.length - 1];
  if (baseline.id === end.id) return null;

  return {
    delta: end.weight_kg - baseline.weight_kg,
    count: monthLogs.length,
    monthLabel: MONTHS_LONG[parseDate(start).month - 1],
  };
};

export type WeightSummary = {
  latest: WeightLog | null;
  daysSinceLast: number | null;
  /** true si nunca se peso o ya pasaron 14 dias. */
  checkDue: boolean;
  daysUntilNext: number;
  monthDelta: number | null;
  lastDelta: number | null;
  /** Cierre del mes anterior; null si no tuvo pesajes. */
  previousMonth: (Omit<MonthChange, 'delta'> & { delta: number | null }) | null;
};

export const summarizeWeightLogs = (
  logs: WeightLog[],
  today: string
): WeightSummary => {
  const sorted = sortWeightLogs(logs);
  const latest = sorted[sorted.length - 1] ?? null;
  const previous = sorted[sorted.length - 2] ?? null;
  const daysSinceLast = latest ? daysBetween(latest.recorded_at, today) : null;

  const currentStart = monthStart(today);
  const prevStart = previousMonthStart(today);
  const prevMonthLogs = sorted.filter(
    (log) => log.recorded_at >= prevStart && log.recorded_at < currentStart
  );
  const prevChange = getMonthChange(sorted, prevStart, currentStart);

  return {
    latest,
    daysSinceLast,
    checkDue:
      daysSinceLast === null || daysSinceLast >= WEIGHT_CHECK_INTERVAL_DAYS,
    daysUntilNext:
      daysSinceLast === null
        ? 0
        : Math.max(0, WEIGHT_CHECK_INTERVAL_DAYS - daysSinceLast),
    monthDelta:
      getMonthChange(sorted, currentStart, addDaysToDateString(today, 1))
        ?.delta ?? null,
    lastDelta:
      latest && previous ? latest.weight_kg - previous.weight_kg : null,
    previousMonth:
      prevMonthLogs.length === 0
        ? null
        : {
            delta: prevChange?.delta ?? null,
            count: prevMonthLogs.length,
            monthLabel: MONTHS_LONG[parseDate(prevStart).month - 1],
          },
  };
};

export type DeltaTone = 'good' | 'bad' | 'neutral';

/** Verde si la variacion va hacia el objetivo, ambar si va en contra. */
export const getDeltaTone = (
  delta: number | null,
  goal: WeightGoal | null
): DeltaTone => {
  if (delta === null || goal === null) return 'neutral';
  const rounded = Math.round(delta * 10) / 10;

  if (goal === 'maintain') {
    return Math.abs(rounded) <= MAINTAIN_TOLERANCE_KG ? 'good' : 'bad';
  }
  if (rounded === 0) return 'neutral';
  if (goal === 'lose') return rounded < 0 ? 'good' : 'bad';
  return rounded > 0 ? 'good' : 'bad';
};

export type ChartRange = 'month' | '3m' | '6m';

export const CHART_RANGES: { id: ChartRange; label: string; days: number }[] = [
  { id: 'month', label: 'Mes', days: 31 },
  { id: '3m', label: '3M', days: 92 },
  { id: '6m', label: '6M', days: 183 },
];

export const filterLogsForRange = (
  logs: WeightLog[],
  range: ChartRange,
  today: string
) => {
  const days = CHART_RANGES.find((item) => item.id === range)?.days ?? 31;
  const from = addDaysToDateString(today, -days);
  return sortWeightLogs(logs).filter((log) => log.recorded_at >= from);
};
