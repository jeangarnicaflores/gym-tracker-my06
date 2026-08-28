import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import {
  ActiveWorkoutDraft,
  clearStoredActiveWorkoutDraft,
  createWorkoutRequestId,
  DraftExerciseDefinition,
  loadStoredActiveWorkoutDraft,
  PendingWorkoutSubmission,
  reconcileActiveWorkoutDraft,
  saveStoredActiveWorkoutDraft,
  WorkoutSubmissionExercise,
} from '@/lib/activeWorkoutDraft';

const AUTOSAVE_DELAY_MS = 120;

type StartActiveRoutineInput = {
  userId: string;
  routineId: string;
  workoutDate: string;
  exercises: DraftExerciseDefinition[];
};

type ActiveWorkoutContextValue = {
  activeDraft: ActiveWorkoutDraft | null;
  hydrating: boolean;
  startOrResumeRoutine: (
    input: StartActiveRoutineInput
  ) => ActiveWorkoutDraft | null;
  updateActiveDraft: (
    expectedRequestId: string,
    updater: (currentDraft: ActiveWorkoutDraft) => ActiveWorkoutDraft
  ) => boolean;
  flushActiveDraft: (expectedRequestId?: string) => Promise<boolean>;
  prepareActiveSubmission: (
    expectedRequestId: string,
    exercises: WorkoutSubmissionExercise[]
  ) => Promise<PendingWorkoutSubmission | null>;
  completeActiveSubmission: (
    expectedRequestId: string,
    workoutId: string
  ) => Promise<boolean>;
  releaseActiveSubmission: (expectedRequestId: string) => Promise<boolean>;
};

const ActiveWorkoutContext = createContext<
  ActiveWorkoutContextValue | undefined
>(undefined);

export function ActiveWorkoutProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(
    null
  );
  const [hydratedUserId, setHydratedUserId] = useState<string | null>(null);
  const draftRef = useRef<ActiveWorkoutDraft | null>(null);
  const pendingDraftRef = useRef<ActiveWorkoutDraft | null>(null);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const releaseTransitionRef = useRef<{
    requestId: string;
    promise: Promise<boolean>;
  } | null>(null);
  const hydrationGenerationRef = useRef(0);
  const hydrating = Boolean(user?.id && hydratedUserId !== user.id);

  const persistPendingDraft = useCallback(async () => {
    const pendingDraft = pendingDraftRef.current;
    pendingDraftRef.current = null;
    autosaveTimerRef.current = null;

    if (!pendingDraft) {
      return true;
    }

    try {
      await saveStoredActiveWorkoutDraft(pendingDraft);
      return true;
    } catch (error) {
      console.warn('No se pudo guardar la sesión activa de entrenamiento:', error);
      const currentDraft = draftRef.current;

      if (
        currentDraft?.clientRequestId === pendingDraft.clientRequestId &&
        currentDraft.revision >= pendingDraft.revision
      ) {
        pendingDraftRef.current = currentDraft;
      }

      return false;
    }
  }, []);

  const scheduleDraftPersistence = useCallback(
    (draft: ActiveWorkoutDraft) => {
      pendingDraftRef.current = draft;

      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }

      autosaveTimerRef.current = setTimeout(() => {
        void persistPendingDraft();
      }, AUTOSAVE_DELAY_MS);
    },
    [persistPendingDraft]
  );

  const flushActiveDraft = useCallback(
    async (expectedRequestId?: string) => {
      const releaseTransition = releaseTransitionRef.current;

      if (releaseTransition) {
        await releaseTransition.promise;
      }

      const currentDraft = draftRef.current;

      if (
        !currentDraft ||
        (expectedRequestId &&
          currentDraft.clientRequestId !== expectedRequestId)
      ) {
        return false;
      }

      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }

      pendingDraftRef.current = currentDraft;
      return persistPendingDraft();
    },
    [persistPendingDraft]
  );

  useEffect(() => {
    const nextUserId = user?.id ?? null;
    const generation = hydrationGenerationRef.current + 1;
    hydrationGenerationRef.current = generation;
    let cancelled = false;

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    const pendingDraft = pendingDraftRef.current ?? draftRef.current;
    pendingDraftRef.current = null;

    if (pendingDraft) {
      void saveStoredActiveWorkoutDraft(pendingDraft).catch((error) => {
        console.warn(
          'No se pudo guardar la sesión al cambiar de usuario:',
          error
        );
      });
    }

    draftRef.current = null;
    setActiveDraft(null);
    setHydratedUserId(null);

    if (!nextUserId) {
      return () => {
        cancelled = true;
      };
    }

    void loadStoredActiveWorkoutDraft(nextUserId).then((storedDraft) => {
      if (
        cancelled ||
        hydrationGenerationRef.current !== generation
      ) {
        return;
      }

      draftRef.current = storedDraft;
      setActiveDraft(storedDraft);
      setHydratedUserId(nextUserId);
    });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        void flushActiveDraft();
      }
    });

    return () => subscription.remove();
  }, [flushActiveDraft]);

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }

      const pendingDraft = pendingDraftRef.current ?? draftRef.current;
      if (pendingDraft) {
        void saveStoredActiveWorkoutDraft(pendingDraft);
      }
    };
  }, []);

  const startOrResumeRoutine = useCallback(
    (input: StartActiveRoutineInput) => {
      if (
        hydrating ||
        user?.id !== input.userId ||
        releaseTransitionRef.current
      ) {
        return null;
      }

      if (
        draftRef.current?.status === 'submission_pending' &&
        draftRef.current.routineId !== input.routineId
      ) {
        return null;
      }

      const nextDraft = reconcileActiveWorkoutDraft(draftRef.current, input);
      draftRef.current = nextDraft;
      setActiveDraft(nextDraft);
      scheduleDraftPersistence(nextDraft);
      return nextDraft;
    },
    [hydrating, scheduleDraftPersistence, user?.id]
  );

  const updateActiveDraft = useCallback(
    (
      expectedRequestId: string,
      updater: (currentDraft: ActiveWorkoutDraft) => ActiveWorkoutDraft
    ) => {
      const currentDraft = draftRef.current;

      if (
        releaseTransitionRef.current ||
        !currentDraft ||
        currentDraft.clientRequestId !== expectedRequestId ||
        currentDraft.status !== 'editing'
      ) {
        return false;
      }

      const updatedDraft = updater(currentDraft);
      const nextDraft: ActiveWorkoutDraft = {
        ...updatedDraft,
        schemaVersion: currentDraft.schemaVersion,
        userId: currentDraft.userId,
        routineId: currentDraft.routineId,
        clientRequestId: currentDraft.clientRequestId,
        workoutDate: currentDraft.workoutDate,
        startedAt: currentDraft.startedAt,
        updatedAt: new Date().toISOString(),
        revision: currentDraft.revision + 1,
      };

      draftRef.current = nextDraft;
      setActiveDraft(nextDraft);
      scheduleDraftPersistence(nextDraft);
      return true;
    },
    [scheduleDraftPersistence]
  );

  const prepareActiveSubmission = useCallback(
    async (
      expectedRequestId: string,
      exercises: WorkoutSubmissionExercise[]
    ) => {
      const currentDraft = draftRef.current;

      if (
        releaseTransitionRef.current ||
        !currentDraft ||
        currentDraft.clientRequestId !== expectedRequestId
      ) {
        return null;
      }

      if (
        currentDraft.status === 'submission_pending' &&
        currentDraft.pendingSubmission
      ) {
        const persisted = await flushActiveDraft(expectedRequestId);
        return persisted ? currentDraft.pendingSubmission : null;
      }

      if (currentDraft.status !== 'editing' || exercises.length === 0) {
        return null;
      }

      const pendingSubmission: PendingWorkoutSubmission = {
        requestId: currentDraft.clientRequestId,
        workoutDate: currentDraft.workoutDate,
        exercises,
        preparedAt: new Date().toISOString(),
      };
      const pendingDraft: ActiveWorkoutDraft = {
        ...currentDraft,
        status: 'submission_pending',
        pendingSubmission,
        submittedWorkoutId: null,
        updatedAt: new Date().toISOString(),
        revision: currentDraft.revision + 1,
      };

      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }

      draftRef.current = pendingDraft;
      setActiveDraft(pendingDraft);
      pendingDraftRef.current = pendingDraft;

      const persisted = await persistPendingDraft();
      return persisted ? pendingSubmission : null;
    },
    [flushActiveDraft, persistPendingDraft]
  );

  const completeActiveSubmission = useCallback(
    async (expectedRequestId: string, workoutId: string) => {
      const currentDraft = draftRef.current;

      if (
        releaseTransitionRef.current ||
        !currentDraft ||
        currentDraft.clientRequestId !== expectedRequestId ||
        currentDraft.status !== 'submission_pending'
      ) {
        return false;
      }

      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }

      pendingDraftRef.current = null;
      const submittedDraft: ActiveWorkoutDraft = {
        ...currentDraft,
        status: 'submitted',
        submittedWorkoutId: workoutId,
        updatedAt: new Date().toISOString(),
        revision: currentDraft.revision + 1,
      };
      draftRef.current = submittedDraft;
      setActiveDraft(submittedDraft);
      let tombstonePersisted = false;

      try {
        await saveStoredActiveWorkoutDraft(submittedDraft);
        tombstonePersisted = true;
      } catch (error) {
        console.warn(
          'No se pudo marcar localmente la sesión como finalizada:',
          error
        );
      }

      let removed = false;

      try {
        await clearStoredActiveWorkoutDraft(currentDraft.userId, expectedRequestId);
        removed = true;
      } catch (error) {
        console.warn('La limpieza local de la sesión quedó pendiente:', error);
      }

      if (
        draftRef.current?.clientRequestId === expectedRequestId &&
        draftRef.current.status === 'submitted'
      ) {
        draftRef.current = null;
      }
      setActiveDraft((current) =>
        current?.clientRequestId === expectedRequestId &&
        current.status === 'submitted'
          ? null
          : current
      );
      return tombstonePersisted || removed;
    },
    []
  );

  const releaseActiveSubmission = useCallback(
    (expectedRequestId: string) => {
      const existingTransition = releaseTransitionRef.current;

      if (existingTransition) {
        return existingTransition.requestId === expectedRequestId
          ? existingTransition.promise
          : Promise.resolve(false);
      }

      const currentDraft = draftRef.current;

      if (
        !currentDraft ||
        currentDraft.clientRequestId !== expectedRequestId ||
        currentDraft.status !== 'submission_pending'
      ) {
        return Promise.resolve(false);
      }

      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }

      const editableDraft: ActiveWorkoutDraft = {
        ...currentDraft,
        clientRequestId: createWorkoutRequestId(),
        status: 'editing',
        pendingSubmission: null,
        submittedWorkoutId: null,
        updatedAt: new Date().toISOString(),
        revision: currentDraft.revision + 1,
      };
      pendingDraftRef.current = null;

      const transitionPromise = (async () => {
        try {
          await saveStoredActiveWorkoutDraft(editableDraft);
        } catch (error) {
          console.warn(
            'No se pudo desbloquear la sesión para corregirla:',
            error
          );
          pendingDraftRef.current = currentDraft;
          return false;
        }

        const latestDraft = draftRef.current;

        if (
          !latestDraft ||
          latestDraft.clientRequestId !== expectedRequestId ||
          latestDraft.status !== 'submission_pending' ||
          latestDraft.revision !== currentDraft.revision
        ) {
          return false;
        }

        draftRef.current = editableDraft;
        setActiveDraft(editableDraft);
        return true;
      })();

      releaseTransitionRef.current = {
        requestId: expectedRequestId,
        promise: transitionPromise,
      };

      void transitionPromise.finally(() => {
        if (releaseTransitionRef.current?.promise === transitionPromise) {
          releaseTransitionRef.current = null;
        }
      });

      return transitionPromise;
    },
    []
  );

  return (
    <ActiveWorkoutContext.Provider
      value={{
        activeDraft,
        hydrating,
        startOrResumeRoutine,
        updateActiveDraft,
        flushActiveDraft,
        prepareActiveSubmission,
        completeActiveSubmission,
        releaseActiveSubmission,
      }}
    >
      {children}
    </ActiveWorkoutContext.Provider>
  );
}

export function useActiveWorkout() {
  const context = useContext(ActiveWorkoutContext);

  if (!context) {
    throw new Error(
      'useActiveWorkout must be used within an ActiveWorkoutProvider'
    );
  }

  return context;
}
