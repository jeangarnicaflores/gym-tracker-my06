import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createExerciseLogDraft,
  ExerciseLogDraft,
  sanitizeWeightInput,
} from '@/lib/workoutTracking';
import { SerieRealizada } from '@/types/database.types';

const STORAGE_VERSION = 1 as const;
const STORAGE_KEY_PREFIX = 'tracker_myss.active_workout.v1';
const MAX_EXERCISES_PER_DRAFT = 50;
const MAX_SERIES_PER_EXERCISE = 12;

export type WorkoutSubmissionExercise = {
  ejercicio_id: string;
  peso_kg: number | null;
  series_realizadas: SerieRealizada[];
};

export type PendingWorkoutSubmission = {
  requestId: string;
  workoutDate: string;
  exercises: WorkoutSubmissionExercise[];
  preparedAt: string;
};

export type ActiveWorkoutDraft = {
  schemaVersion: typeof STORAGE_VERSION;
  userId: string;
  routineId: string;
  clientRequestId: string;
  workoutDate: string;
  startedAt: string;
  updatedAt: string;
  revision: number;
  status: 'editing' | 'submission_pending' | 'submitted';
  pendingSubmission: PendingWorkoutSubmission | null;
  submittedWorkoutId: string | null;
  expandedExerciseId: string | null;
  completedExerciseIds: string[];
  exerciseLogs: Record<string, ExerciseLogDraft>;
};

export type DraftExerciseDefinition = {
  id: string;
  initialSeriesCount: number;
};

type CreateDraftInput = {
  userId: string;
  routineId: string;
  workoutDate: string;
  exercises: DraftExerciseDefinition[];
};

const storageQueues = new Map<string, Promise<void>>();

const getStorageKey = (userId: string) =>
  `${STORAGE_KEY_PREFIX}.${userId.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

const enqueueStorageOperation = <T>(
  userId: string,
  operation: () => Promise<T>
): Promise<T> => {
  const previous = storageQueues.get(userId) ?? Promise.resolve();
  const result = previous.catch(() => undefined).then(operation);
  const barrier = result.then(
    () => undefined,
    () => undefined
  );

  storageQueues.set(userId, barrier);
  void barrier.finally(() => {
    if (storageQueues.get(userId) === barrier) {
      storageQueues.delete(userId);
    }
  });

  return result;
};

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const isChileDateString = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

const sanitizeExerciseLog = (
  value: unknown,
  fallbackSeriesCount: number
): ExerciseLogDraft => {
  const fallback = createExerciseLogDraft(fallbackSeriesCount);

  if (!value || typeof value !== 'object') {
    return fallback;
  }

  const candidate = value as Partial<ExerciseLogDraft>;
  const rawSeriesCount = Number(candidate.seriesCount);
  const seriesCount = Number.isInteger(rawSeriesCount)
    ? Math.min(MAX_SERIES_PER_EXERCISE, Math.max(1, rawSeriesCount))
    : fallback.seriesCount;
  const rawSets = Array.isArray(candidate.sets) ? candidate.sets : [];

  return {
    seriesCount,
    sets: Array.from({ length: seriesCount }, (_, index) => {
      const rawSet = rawSets[index];

      if (!rawSet || typeof rawSet !== 'object') {
        return { reps: '', peso: '' };
      }

      const set = rawSet as { reps?: unknown; peso?: unknown };
      return {
        reps: typeof set.reps === 'string' ? set.reps.slice(0, 20) : '',
        peso:
          typeof set.peso === 'string'
            ? sanitizeWeightInput(set.peso).slice(0, 20)
            : '',
      };
    }),
  };
};

const sanitizeSubmissionSeries = (value: unknown): SerieRealizada[] | null => {
  if (!Array.isArray(value) || value.length > MAX_SERIES_PER_EXERCISE) {
    return null;
  }

  const series: SerieRealizada[] = [];

  for (const rawSet of value) {
    if (!rawSet || typeof rawSet !== 'object') {
      return null;
    }

    const set = rawSet as Partial<SerieRealizada>;
    const serie = Number(set.serie);
    const hasValidReps =
      set.reps === null ||
      (typeof set.reps === 'string' && set.reps.length <= 20);
    const hasValidWeight =
      set.peso_kg === null ||
      (typeof set.peso_kg === 'number' &&
        Number.isFinite(set.peso_kg) &&
        set.peso_kg >= 0 &&
        set.peso_kg <= 9999.99);

    if (!Number.isInteger(serie) || serie < 1 || !hasValidReps || !hasValidWeight) {
      return null;
    }

    series.push({
      serie,
      reps: set.reps ?? null,
      peso_kg: set.peso_kg ?? null,
    });
  }

  return series;
};

const sanitizePendingSubmission = (
  value: unknown,
  expectedRequestId: string,
  expectedWorkoutDate: string
): PendingWorkoutSubmission | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<PendingWorkoutSubmission>;

  if (
    candidate.requestId !== expectedRequestId ||
    candidate.workoutDate !== expectedWorkoutDate ||
    !isNonEmptyString(candidate.preparedAt) ||
    !Array.isArray(candidate.exercises) ||
    candidate.exercises.length < 1 ||
    candidate.exercises.length > MAX_EXERCISES_PER_DRAFT
  ) {
    return null;
  }

  const exercises: WorkoutSubmissionExercise[] = [];
  const seenExerciseIds = new Set<string>();

  for (const rawExercise of candidate.exercises) {
    if (!rawExercise || typeof rawExercise !== 'object') {
      return null;
    }

    const exercise = rawExercise as Partial<WorkoutSubmissionExercise>;
    const exerciseId = exercise.ejercicio_id;
    const series = sanitizeSubmissionSeries(exercise.series_realizadas);
    const hasValidWeight =
      exercise.peso_kg === null ||
      (typeof exercise.peso_kg === 'number' &&
        Number.isFinite(exercise.peso_kg) &&
        exercise.peso_kg >= 0 &&
        exercise.peso_kg <= 9999.99);

    if (
      !isNonEmptyString(exerciseId) ||
      seenExerciseIds.has(exerciseId) ||
      !series ||
      !hasValidWeight
    ) {
      return null;
    }

    seenExerciseIds.add(exerciseId);
    exercises.push({
      ejercicio_id: exerciseId,
      peso_kg: exercise.peso_kg ?? null,
      series_realizadas: series,
    });
  }

  return {
    requestId: expectedRequestId,
    workoutDate: expectedWorkoutDate,
    exercises,
    preparedAt: candidate.preparedAt,
  };
};

const sanitizeStoredDraft = (
  value: unknown,
  expectedUserId: string
): ActiveWorkoutDraft | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<ActiveWorkoutDraft>;

  if (
    candidate.schemaVersion !== STORAGE_VERSION ||
    candidate.userId !== expectedUserId ||
    !isNonEmptyString(candidate.routineId) ||
    !isNonEmptyString(candidate.clientRequestId) ||
    !isChileDateString(candidate.workoutDate) ||
    !isNonEmptyString(candidate.startedAt) ||
    !isNonEmptyString(candidate.updatedAt)
  ) {
    return null;
  }

  const rawLogs =
    candidate.exerciseLogs && typeof candidate.exerciseLogs === 'object'
      ? candidate.exerciseLogs
      : {};
  const exerciseLogs = Object.fromEntries(
    Object.entries(rawLogs)
      .filter(([exerciseId]) => isNonEmptyString(exerciseId))
      .slice(0, MAX_EXERCISES_PER_DRAFT)
      .map(([exerciseId, log]) => [exerciseId, sanitizeExerciseLog(log, 1)])
  );
  const knownExerciseIds = new Set(Object.keys(exerciseLogs));
  const completedExerciseIds = Array.from(
    new Set(
      (Array.isArray(candidate.completedExerciseIds)
        ? candidate.completedExerciseIds
        : []
      ).filter(
        (exerciseId): exerciseId is string =>
          isNonEmptyString(exerciseId) && knownExerciseIds.has(exerciseId)
      )
    )
  ).slice(0, MAX_EXERCISES_PER_DRAFT);
  const expandedExerciseId =
    isNonEmptyString(candidate.expandedExerciseId) &&
    knownExerciseIds.has(candidate.expandedExerciseId)
      ? candidate.expandedExerciseId
      : null;
  const revision = Number(candidate.revision);
  const pendingSubmission = sanitizePendingSubmission(
    candidate.pendingSubmission,
    candidate.clientRequestId,
    candidate.workoutDate
  );
  const status =
    candidate.status === 'submitted'
      ? 'submitted'
      : candidate.status === 'submission_pending' && pendingSubmission
        ? 'submission_pending'
        : 'editing';

  return {
    schemaVersion: STORAGE_VERSION,
    userId: expectedUserId,
    routineId: candidate.routineId,
    clientRequestId: candidate.clientRequestId,
    workoutDate: candidate.workoutDate,
    startedAt: candidate.startedAt,
    updatedAt: candidate.updatedAt,
    revision:
      Number.isInteger(revision) && revision > 0 ? revision : 1,
    status,
    pendingSubmission:
      status === 'editing' ? null : pendingSubmission,
    submittedWorkoutId:
      status === 'submitted' && isNonEmptyString(candidate.submittedWorkoutId)
        ? candidate.submittedWorkoutId
        : null,
    expandedExerciseId,
    completedExerciseIds,
    exerciseLogs,
  };
};

export const createWorkoutRequestId = () => {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (token) => {
    const randomValue = Math.floor(Math.random() * 16);
    const value = token === 'x' ? randomValue : (randomValue & 0x3) | 0x8;
    return value.toString(16);
  });
};

export const createActiveWorkoutDraft = ({
  userId,
  routineId,
  workoutDate,
  exercises,
}: CreateDraftInput): ActiveWorkoutDraft => {
  const now = new Date().toISOString();

  return {
    schemaVersion: STORAGE_VERSION,
    userId,
    routineId,
    clientRequestId: createWorkoutRequestId(),
    workoutDate,
    startedAt: now,
    updatedAt: now,
    revision: 1,
    status: 'editing',
    pendingSubmission: null,
    submittedWorkoutId: null,
    expandedExerciseId: null,
    completedExerciseIds: [],
    exerciseLogs: Object.fromEntries(
      exercises.slice(0, MAX_EXERCISES_PER_DRAFT).map((exercise) => [
        exercise.id,
        createExerciseLogDraft(exercise.initialSeriesCount),
      ])
    ),
  };
};

export const reconcileActiveWorkoutDraft = (
  currentDraft: ActiveWorkoutDraft | null,
  input: CreateDraftInput
): ActiveWorkoutDraft => {
  if (
    !currentDraft ||
    currentDraft.userId !== input.userId ||
    currentDraft.routineId !== input.routineId
  ) {
    return createActiveWorkoutDraft(input);
  }

  const activeExercises = input.exercises.slice(0, MAX_EXERCISES_PER_DRAFT);
  const activeExerciseIds = new Set(activeExercises.map((exercise) => exercise.id));
  const now = new Date().toISOString();

  return {
    ...currentDraft,
    updatedAt: now,
    revision: currentDraft.revision + 1,
    expandedExerciseId:
      currentDraft.expandedExerciseId &&
      activeExerciseIds.has(currentDraft.expandedExerciseId)
        ? currentDraft.expandedExerciseId
        : null,
    completedExerciseIds: currentDraft.completedExerciseIds.filter(
      (exerciseId) => activeExerciseIds.has(exerciseId)
    ),
    exerciseLogs: Object.fromEntries(
      activeExercises.map((exercise) => [
        exercise.id,
        sanitizeExerciseLog(
          currentDraft.exerciseLogs[exercise.id],
          exercise.initialSeriesCount
        ),
      ])
    ),
  };
};

export const loadStoredActiveWorkoutDraft = (userId: string) =>
  enqueueStorageOperation(userId, async () => {
    const storageKey = getStorageKey(userId);

    try {
      const storedValue = await AsyncStorage.getItem(storageKey);

      if (!storedValue) {
        return null;
      }

      const draft = sanitizeStoredDraft(JSON.parse(storedValue), userId);

      if (!draft) {
        await AsyncStorage.removeItem(storageKey);
        return null;
      }

      if (draft.status === 'submitted') {
        try {
          await AsyncStorage.removeItem(storageKey);
        } catch (error) {
          console.warn(
            'La limpieza local del entrenamiento finalizado sigue pendiente:',
            error
          );
        }

        return null;
      }

      return draft;
    } catch (error) {
      console.warn('No se pudo cargar la sesión activa de entrenamiento:', error);
      return null;
    }
  });

export const saveStoredActiveWorkoutDraft = (draft: ActiveWorkoutDraft) =>
  enqueueStorageOperation(draft.userId, async () => {
    await AsyncStorage.setItem(getStorageKey(draft.userId), JSON.stringify(draft));
  });

export const clearStoredActiveWorkoutDraft = (
  userId: string,
  expectedRequestId: string
) =>
  enqueueStorageOperation(userId, async () => {
    const storageKey = getStorageKey(userId);
    const storedValue = await AsyncStorage.getItem(storageKey);

    if (!storedValue) {
      return;
    }

    let storedDraft: ActiveWorkoutDraft | null = null;

    try {
      storedDraft = sanitizeStoredDraft(JSON.parse(storedValue), userId);
    } catch {
      storedDraft = null;
    }

    if (!storedDraft || storedDraft.clientRequestId === expectedRequestId) {
      await AsyncStorage.removeItem(storageKey);
    }
  });
