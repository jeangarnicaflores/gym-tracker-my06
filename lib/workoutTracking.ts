import { SerieRealizada } from '@/types/database.types';

export interface ExerciseSetDraft {
  reps: string;
  peso: string;
}

export interface ExerciseLogDraft {
  seriesCount: number;
  sets: ExerciseSetDraft[];
}

const MAX_SERIES_PER_EXERCISE = 12;

const createEmptySetDraft = (): ExerciseSetDraft => ({
  reps: '',
  peso: '',
});

export const createExerciseLogDraft = (
  initialSeriesCount: number
): ExerciseLogDraft => {
  const safeSeriesCount = Math.min(
    MAX_SERIES_PER_EXERCISE,
    Math.max(1, initialSeriesCount || 1)
  );

  return {
    seriesCount: safeSeriesCount,
    sets: Array.from({ length: safeSeriesCount }, createEmptySetDraft),
  };
};

export const resizeExerciseLogDraft = (
  currentDraft: ExerciseLogDraft | undefined,
  nextSeriesCount: number
): ExerciseLogDraft => {
  const safeSeriesCount = Math.min(
    MAX_SERIES_PER_EXERCISE,
    Math.max(1, nextSeriesCount || 1)
  );
  const baseDraft = currentDraft ?? createExerciseLogDraft(safeSeriesCount);

  return {
    seriesCount: safeSeriesCount,
    sets: Array.from({ length: safeSeriesCount }, (_, index) => {
      return baseDraft.sets[index] ?? createEmptySetDraft();
    }),
  };
};

export const sanitizeWeightInput = (value: string) => {
  const sanitizedValue = value.replace(',', '.').replace(/[^0-9.]/g, '');
  const parts = sanitizedValue.split('.');

  if (parts.length <= 2) {
    return (
      parts[0] + (parts[1] !== undefined ? `.${parts[1].slice(0, 2)}` : '')
    );
  }

  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
};

export const parseWeightInput = (value?: string | null) => {
  if (!value?.trim()) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const serializeSeriesDraft = (
  draft: ExerciseLogDraft | undefined
): SerieRealizada[] => {
  if (!draft) {
    return [];
  }

  return draft.sets.slice(0, draft.seriesCount).map((set, index) => ({
    serie: index + 1,
    reps: set.reps.trim() || null,
    peso_kg: parseWeightInput(set.peso),
  }));
};

const isSerieRealizada = (value: unknown): value is SerieRealizada => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<SerieRealizada>;
  const hasValidSerie = typeof candidate.serie === 'number';
  const hasValidReps =
    candidate.reps === null || typeof candidate.reps === 'string';
  const hasValidPeso =
    candidate.peso_kg === null || typeof candidate.peso_kg === 'number';

  return hasValidSerie && hasValidReps && hasValidPeso;
};

export const getSeriesFromRecord = (
  series: SerieRealizada[] | null | undefined
) => {
  if (!Array.isArray(series)) {
    return [];
  }

  return series.filter(isSerieRealizada).sort((a, b) => a.serie - b.serie);
};

export const getHeaviestWeight = (
  pesoResumen: number | null | undefined,
  series: SerieRealizada[] | null | undefined
) => {
  const weights = getSeriesFromRecord(series)
    .map((set) => set.peso_kg)
    .filter((peso): peso is number => peso !== null);

  if (weights.length > 0) {
    return Math.max(...weights);
  }

  return pesoResumen ?? null;
};

export const formatWeight = (value: number | null | undefined) => {
  if (value === null || value === undefined) {
    return 'Sin peso';
  }

  return `${Number(value).toString()} kg`;
};
