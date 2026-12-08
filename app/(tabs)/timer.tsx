import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  Flag,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { CoachEntryButton } from '@/components/CoachEntryButton';
import {
  formatCountdown,
  formatPresetDuration,
  formatStopwatch,
  getCountdownRemainingMs,
  getStopwatchElapsedMs,
  SECOND_MS,
} from '@/lib/timerClock';
import {
  loadTimerPresets,
  MAX_CUSTOM_TIMER_PRESETS,
  saveTimerPresets,
  TimerPreset,
} from '@/lib/timerPresets';
import {
  cancelTimerFinishedNotification,
  scheduleTimerFinishedNotification,
} from '@/lib/timerNotifications';

type TimerMode = 'countdown' | 'stopwatch';

type StopwatchLap = {
  id: string;
  number: number;
  splitMs: number;
  totalMs: number;
};

const DEFAULT_TIMER_SECONDS = 15 * 60;
const WHEEL_ITEM_HEIGHT = 44;

const FIXED_TIMER_PRESETS: TimerPreset[] = [
  { id: 'fixed-15-minutes', name: '15:00', durationSeconds: 15 * 60 },
  { id: 'fixed-30-minutes', name: '30:00', durationSeconds: 30 * 60 },
];

const HOUR_VALUES = Array.from({ length: 24 }, (_, index) => index);
const MINUTE_VALUES = Array.from({ length: 60 }, (_, index) => index);
const SECOND_VALUES = Array.from({ length: 60 }, (_, index) => index);

const createPresetId = () =>
  `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const padWheelValue = (value: number) => value.toString().padStart(2, '0');

type WheelColumnProps = {
  label: string;
  values: number[];
  value: number;
  onChange: (value: number) => void;
};

function WheelColumn({ label, values, value, onChange }: WheelColumnProps) {
  const listRef = useRef<FlatList<number>>(null);

  const commitScrollValue = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const rawIndex = Math.round(
      event.nativeEvent.contentOffset.y / WHEEL_ITEM_HEIGHT
    );
    const index = Math.max(0, Math.min(values.length - 1, rawIndex));
    onChange(values[index]);
  };

  const selectValue = (nextValue: number) => {
    const index = values.indexOf(nextValue);
    onChange(nextValue);

    if (index >= 0) {
      listRef.current?.scrollToIndex({ index, animated: true });
    }
  };

  return (
    <View style={styles.wheelColumn}>
      <Text style={styles.wheelLabel}>{label}</Text>
      <View
        style={styles.wheelViewport}
        accessibilityLabel={`Selector de ${label.toLowerCase()}`}
      >
        <View pointerEvents="none" style={styles.wheelSelection} />
        <FlatList
          ref={listRef}
          data={values}
          keyExtractor={(item) => item.toString()}
          renderItem={({ item }) => (
            <Pressable
              style={styles.wheelItem}
              onPress={() => selectValue(item)}
              accessibilityRole="button"
              accessibilityLabel={`${item} ${label.toLowerCase()}`}
              accessibilityState={{ selected: item === value }}
            >
              <Text
                style={[
                  styles.wheelItemText,
                  item === value && styles.wheelItemTextSelected,
                ]}
              >
                {padWheelValue(item)}
              </Text>
            </Pressable>
          )}
          extraData={value}
          initialScrollIndex={Math.max(0, values.indexOf(value))}
          getItemLayout={(_data, index) => ({
            length: WHEEL_ITEM_HEIGHT,
            offset: WHEEL_ITEM_HEIGHT * index,
            index,
          })}
          contentContainerStyle={styles.wheelContent}
          showsVerticalScrollIndicator={false}
          snapToInterval={WHEEL_ITEM_HEIGHT}
          decelerationRate="fast"
          onMomentumScrollEnd={commitScrollValue}
          onScrollEndDrag={commitScrollValue}
          keyboardShouldPersistTaps="handled"
        />
      </View>
    </View>
  );
}

export function TimerExperience({ onClose }: { onClose?: () => void }) {
  const { user } = useAuth();
  // La pestana y el modal tienen su propio temporizador y su propio aviso.
  const notificationKey = onClose ? 'modal' : 'tab';
  const [mode, setMode] = useState<TimerMode>('countdown');

  const [customPresets, setCustomPresets] = useState<TimerPreset[]>([]);
  const [presetsLoading, setPresetsLoading] = useState(true);
  const [presetSaving, setPresetSaving] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState(
    FIXED_TIMER_PRESETS[0].id
  );
  const [selectedDurationSeconds, setSelectedDurationSeconds] = useState(
    DEFAULT_TIMER_SECONDS
  );

  const [remainingMs, setRemainingMs] = useState(
    DEFAULT_TIMER_SECONDS * SECOND_MS
  );
  const [timerRunning, setTimerRunning] = useState(false);
  const timerDeadlineRef = useRef<number | null>(null);
  const timerCompletionNotifiedRef = useRef(false);

  const [stopwatchElapsedMs, setStopwatchElapsedMs] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [laps, setLaps] = useState<StopwatchLap[]>([]);
  const stopwatchStartedAtRef = useRef<number | null>(null);
  const stopwatchAccumulatedMsRef = useRef(0);
  const lapIdRef = useRef(0);

  const [presetEditorVisible, setPresetEditorVisible] = useState(false);
  const [replacementVisible, setReplacementVisible] = useState(false);
  const [editorSession, setEditorSession] = useState(0);
  const [presetName, setPresetName] = useState('');
  const [presetHours, setPresetHours] = useState(0);
  const [presetMinutes, setPresetMinutes] = useState(1);
  const [presetSeconds, setPresetSeconds] = useState(0);
  const [pendingReplacement, setPendingReplacement] =
    useState<TimerPreset | null>(null);
  // Id del tiempo personalizado que se esta editando; null = creando uno nuevo.
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const allPresets = useMemo(
    () => [...FIXED_TIMER_PRESETS, ...customPresets],
    [customPresets]
  );

  const draftDurationSeconds =
    presetHours * 3_600 + presetMinutes * 60 + presetSeconds;
  const presetDraftValid =
    presetName.trim().length > 0 && draftDurationSeconds > 0;

  const notifyCountdownComplete = useCallback(() => {
    if (timerCompletionNotifiedRef.current) {
      return;
    }

    timerCompletionNotifiedRef.current = true;

    if (Platform.OS !== 'web') {
      Vibration.vibrate(
        Platform.OS === 'android' ? [0, 250, 120, 250] : 500
      );
    }

    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success
    ).catch(() => undefined);

    Alert.alert('Tiempo completado', 'El temporizador llegó a 00:00.');
  }, []);

  const syncCountdown = useCallback(() => {
    const deadlineMs = timerDeadlineRef.current;

    if (deadlineMs === null) {
      return;
    }

    const nextRemainingMs = getCountdownRemainingMs(deadlineMs);
    setRemainingMs(nextRemainingMs);

    if (nextRemainingMs === 0) {
      timerDeadlineRef.current = null;
      setTimerRunning(false);
      notifyCountdownComplete();
      // Con la app abierta basta el aviso en pantalla; en segundo plano
      // se deja la notificacion del sistema.
      if (AppState.currentState === 'active') {
        void cancelTimerFinishedNotification(notificationKey);
      }
    }
  }, [notificationKey, notifyCountdownComplete]);

  const syncStopwatch = useCallback(() => {
    const startedAtMs = stopwatchStartedAtRef.current;

    if (startedAtMs === null) {
      return;
    }

    setStopwatchElapsedMs(
      getStopwatchElapsedMs(
        stopwatchAccumulatedMsRef.current,
        startedAtMs
      )
    );
  }, []);

  const resetCountdownToDuration = useCallback((durationSeconds: number) => {
    timerDeadlineRef.current = null;
    void cancelTimerFinishedNotification(notificationKey);
    timerCompletionNotifiedRef.current = false;
    Vibration.cancel();
    setTimerRunning(false);
    setRemainingMs(durationSeconds * SECOND_MS);
  }, [notificationKey]);

  const selectTimerPreset = useCallback(
    (preset: TimerPreset) => {
      setSelectedPresetId(preset.id);
      setSelectedDurationSeconds(preset.durationSeconds);
      resetCountdownToDuration(preset.durationSeconds);
    },
    [resetCountdownToDuration]
  );

  useEffect(() => {
    let cancelled = false;

    timerDeadlineRef.current = null;
    void cancelTimerFinishedNotification(notificationKey);
    stopwatchStartedAtRef.current = null;
    stopwatchAccumulatedMsRef.current = 0;
    timerCompletionNotifiedRef.current = false;
    setTimerRunning(false);
    setStopwatchRunning(false);
    setStopwatchElapsedMs(0);
    setLaps([]);
    setSelectedPresetId(FIXED_TIMER_PRESETS[0].id);
    setSelectedDurationSeconds(DEFAULT_TIMER_SECONDS);
    setRemainingMs(DEFAULT_TIMER_SECONDS * SECOND_MS);
    setCustomPresets([]);

    if (!user?.id) {
      setPresetsLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setPresetsLoading(true);

    void loadTimerPresets(user.id).then((storedPresets) => {
      if (!cancelled) {
        setCustomPresets(storedPresets);
        setPresetsLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [notificationKey, user?.id]);

  useEffect(() => {
    if (!timerRunning) {
      return;
    }

    syncCountdown();
    const interval = setInterval(syncCountdown, 200);

    return () => clearInterval(interval);
  }, [syncCountdown, timerRunning]);

  useEffect(() => {
    if (!stopwatchRunning) {
      return;
    }

    syncStopwatch();
    const interval = setInterval(syncStopwatch, 40);

    return () => clearInterval(interval);
  }, [stopwatchRunning, syncStopwatch]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        return;
      }

      if (timerDeadlineRef.current !== null) {
        syncCountdown();
      }

      if (stopwatchStartedAtRef.current !== null) {
        syncStopwatch();
      }
    });

    return () => subscription.remove();
  }, [syncCountdown, syncStopwatch]);

  useEffect(
    () => () => {
      Vibration.cancel();
      void cancelTimerFinishedNotification(notificationKey);
    },
    [notificationKey]
  );

  const handleTimerToggle = () => {
    if (timerRunning) {
      const nextRemainingMs =
        timerDeadlineRef.current === null
          ? remainingMs
          : getCountdownRemainingMs(timerDeadlineRef.current);

      timerDeadlineRef.current = null;
      void cancelTimerFinishedNotification(notificationKey);
      setRemainingMs(nextRemainingMs);
      setTimerRunning(false);

      if (nextRemainingMs === 0) {
        notifyCountdownComplete();
      }

      return;
    }

    const durationMs =
      remainingMs > 0
        ? remainingMs
        : selectedDurationSeconds * SECOND_MS;

    timerCompletionNotifiedRef.current = false;
    const deadlineMs = Date.now() + durationMs;
    timerDeadlineRef.current = deadlineMs;
    void scheduleTimerFinishedNotification(
      notificationKey,
      deadlineMs,
      allPresets.find((preset) => preset.id === selectedPresetId)?.name
    );
    setRemainingMs(durationMs);
    setTimerRunning(true);
  };

  const handleStopwatchToggle = () => {
    if (stopwatchRunning) {
      const nextElapsedMs = getStopwatchElapsedMs(
        stopwatchAccumulatedMsRef.current,
        stopwatchStartedAtRef.current
      );

      stopwatchAccumulatedMsRef.current = nextElapsedMs;
      stopwatchStartedAtRef.current = null;
      setStopwatchElapsedMs(nextElapsedMs);
      setStopwatchRunning(false);
      return;
    }

    stopwatchStartedAtRef.current = Date.now();
    setStopwatchRunning(true);
  };

  const handleLap = () => {
    if (!stopwatchRunning || stopwatchStartedAtRef.current === null) {
      return;
    }

    const totalMs = getStopwatchElapsedMs(
      stopwatchAccumulatedMsRef.current,
      stopwatchStartedAtRef.current
    );

    lapIdRef.current += 1;
    setStopwatchElapsedMs(totalMs);
    setLaps((currentLaps) => {
      const previousTotalMs = currentLaps[0]?.totalMs ?? 0;

      return [
        {
          id: `lap-${Date.now()}-${lapIdRef.current}`,
          number: currentLaps.length + 1,
          splitMs: Math.max(0, totalMs - previousTotalMs),
          totalMs,
        },
        ...currentLaps,
      ];
    });

    void Haptics.selectionAsync().catch(() => undefined);
  };

  const resetStopwatch = () => {
    stopwatchStartedAtRef.current = null;
    stopwatchAccumulatedMsRef.current = 0;
    lapIdRef.current = 0;
    setStopwatchRunning(false);
    setStopwatchElapsedMs(0);
    setLaps([]);
  };

  const openPresetEditor = (preset?: TimerPreset) => {
    if (preset) {
      setPresetName(preset.name);
      setPresetHours(Math.floor(preset.durationSeconds / 3_600));
      setPresetMinutes(Math.floor((preset.durationSeconds % 3_600) / 60));
      setPresetSeconds(preset.durationSeconds % 60);
    } else {
      setPresetName('');
      setPresetHours(0);
      setPresetMinutes(1);
      setPresetSeconds(0);
    }
    setEditingPresetId(preset?.id ?? null);
    setConfirmingDelete(false);
    setPendingReplacement(null);
    setEditorSession((current) => current + 1);
    setPresetEditorVisible(true);
  };

  const persistCustomPresets = async (
    nextPresets: TimerPreset[],
    presetToSelect: TimerPreset
  ) => {
    if (!user?.id) {
      return false;
    }

    setPresetSaving(true);

    try {
      const storedPresets = await saveTimerPresets(user.id, nextPresets);
      const storedSelection = storedPresets.find(
        (preset) => preset.id === presetToSelect.id
      );

      setCustomPresets(storedPresets);

      if (storedSelection) {
        selectTimerPreset(storedSelection);
      }

      return true;
    } catch (error) {
      console.error('No se pudo guardar el tiempo personalizado:', error);
      Alert.alert(
        'No se pudo guardar',
        'Intenta guardar el tiempo personalizado nuevamente.'
      );
      return false;
    } finally {
      setPresetSaving(false);
    }
  };

  const handleSavePreset = async () => {
    if (!presetDraftValid || presetSaving) {
      return;
    }

    const draftPreset: TimerPreset = {
      id: editingPresetId ?? createPresetId(),
      name: presetName.trim().slice(0, 20),
      durationSeconds: draftDurationSeconds,
    };

    if (editingPresetId) {
      const saved = await persistCustomPresets(
        customPresets.map((preset) =>
          preset.id === editingPresetId ? draftPreset : preset
        ),
        draftPreset
      );

      if (saved) {
        setPresetEditorVisible(false);
      }
      return;
    }

    if (customPresets.length >= MAX_CUSTOM_TIMER_PRESETS) {
      setPendingReplacement(draftPreset);
      setPresetEditorVisible(false);
      setReplacementVisible(true);
      return;
    }

    const saved = await persistCustomPresets(
      [...customPresets, draftPreset],
      draftPreset
    );

    if (saved) {
      setPresetEditorVisible(false);
    }
  };

  const handleDeletePreset = async () => {
    if (!editingPresetId || !user?.id || presetSaving) {
      return;
    }

    // Primer toque: pide confirmacion dentro del mismo editor.
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }

    setPresetSaving(true);

    try {
      const storedPresets = await saveTimerPresets(
        user.id,
        customPresets.filter((preset) => preset.id !== editingPresetId)
      );
      setCustomPresets(storedPresets);

      if (selectedPresetId === editingPresetId && !timerRunning) {
        selectTimerPreset(FIXED_TIMER_PRESETS[0]);
      }

      setPresetEditorVisible(false);
    } catch (error) {
      console.error('No se pudo eliminar el tiempo personalizado:', error);
      Alert.alert(
        'No se pudo eliminar',
        'Intenta eliminar el tiempo personalizado nuevamente.'
      );
    } finally {
      setPresetSaving(false);
      setConfirmingDelete(false);
    }
  };

  const handleReplacePreset = async (presetId: string) => {
    if (!pendingReplacement || presetSaving) {
      return;
    }

    const replacement = { ...pendingReplacement, id: presetId };
    const nextPresets = customPresets.map((preset) =>
      preset.id === presetId ? replacement : preset
    );
    const saved = await persistCustomPresets(nextPresets, replacement);

    if (saved) {
      setPendingReplacement(null);
      setReplacementVisible(false);
    }
  };

  const cancelReplacement = () => {
    if (presetSaving) {
      return;
    }

    setPendingReplacement(null);
    setReplacementVisible(false);
    setEditorSession((current) => current + 1);
    setPresetEditorVisible(true);
  };

  const renderCountdown = () => (
    <>
      <View style={styles.displayCard}>
        <Text style={styles.displayLabel}>Tiempo restante</Text>
        <Text
          style={styles.timerDisplay}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          accessibilityRole="timer"
          accessibilityLabel={`Tiempo restante ${formatCountdown(remainingMs)}`}
        >
          {formatCountdown(remainingMs)}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tiempos rápidos</Text>
        <View style={styles.chipContainer}>
          {allPresets.map((preset) => {
            const isSelected = selectedPresetId === preset.id;
            const isFixed = preset.id.startsWith('fixed-');
            const label = isFixed
              ? preset.name
              : `${preset.name} · ${formatPresetDuration(preset.durationSeconds)}`;

            return (
              <TouchableOpacity
                key={preset.id}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => selectTimerPreset(preset)}
                onLongPress={
                  isFixed ? undefined : () => openPresetEditor(preset)
                }
                delayLongPress={350}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Seleccionar tiempo ${label}`}
                accessibilityHint={
                  isFixed
                    ? undefined
                    : 'Mantén presionado para editar o eliminar'
                }
                accessibilityState={{ selected: isSelected }}
              >
                <Text
                  style={[
                    styles.chipText,
                    isSelected && styles.chipTextSelected,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={[
              styles.createChip,
              presetsLoading && styles.createChipDisabled,
            ]}
            onPress={() => openPresetEditor()}
            disabled={presetsLoading}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Crear tiempo personalizado"
            accessibilityState={{ disabled: presetsLoading }}
          >
            <Plus size={17} color="#6b7280" />
            <Text style={styles.createChipText}>
              Crear ({customPresets.length}/{MAX_CUSTOM_TIMER_PRESETS})
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.presetHintRow}>
          {presetsLoading ? (
            <ActivityIndicator size="small" color="#3b82f6" />
          ) : null}
          <Text style={styles.helperText}>
            Puedes guardar hasta {MAX_CUSTOM_TIMER_PRESETS} tiempos personalizados.
            {customPresets.length > 0
              ? ' Mantén presionado uno para editarlo o eliminarlo.'
              : ''}
          </Text>
        </View>
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleTimerToggle}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={timerRunning ? 'Pausar temporizador' : 'Iniciar temporizador'}
        >
          {timerRunning ? (
            <Pause size={20} color="#fff" fill="#fff" />
          ) : (
            <Play size={20} color="#fff" fill="#fff" />
          )}
          <Text style={styles.primaryButtonText}>
            {timerRunning ? 'Pausar' : 'Iniciar'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => resetCountdownToDuration(selectedDurationSeconds)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Reiniciar temporizador"
        >
          <RotateCcw size={22} color="#374151" />
        </TouchableOpacity>
      </View>
    </>
  );

  const renderStopwatch = () => (
    <>
      <View style={styles.displayCard}>
        <Text style={styles.displayLabel}>Tiempo transcurrido</Text>
        <Text
          style={[styles.timerDisplay, styles.stopwatchDisplay]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.62}
          accessibilityRole="timer"
          accessibilityLabel={`Tiempo transcurrido ${formatStopwatch(stopwatchElapsedMs)}`}
        >
          {formatStopwatch(stopwatchElapsedMs)}
        </Text>
      </View>

      <View style={styles.stopwatchControls}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleStopwatchToggle}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={stopwatchRunning ? 'Pausar cronómetro' : 'Iniciar cronómetro'}
        >
          {stopwatchRunning ? (
            <Pause size={20} color="#fff" fill="#fff" />
          ) : (
            <Play size={20} color="#fff" fill="#fff" />
          )}
          <Text style={styles.primaryButtonText}>
            {stopwatchRunning ? 'Pausar' : 'Iniciar'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.secondaryButton,
            !stopwatchRunning && styles.buttonDisabled,
          ]}
          onPress={handleLap}
          disabled={!stopwatchRunning}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Registrar vuelta"
          accessibilityState={{ disabled: !stopwatchRunning }}
        >
          <Flag
            size={19}
            color={stopwatchRunning ? '#2563eb' : '#9ca3af'}
          />
          <Text
            style={[
              styles.secondaryButtonText,
              !stopwatchRunning && styles.buttonDisabledText,
            ]}
          >
            Vuelta
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={resetStopwatch}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Reiniciar cronómetro"
        >
          <RotateCcw size={22} color="#374151" />
        </TouchableOpacity>
      </View>

      <View style={styles.lapsSection}>
        <View style={styles.lapsHeader}>
          <Text style={styles.sectionTitle}>Vueltas</Text>
          <Text style={styles.lapCount}>{laps.length}</Text>
        </View>

        {laps.length === 0 ? (
          <View style={styles.emptyLapsCard}>
            <Flag size={24} color="#9ca3af" />
            <Text style={styles.emptyLapsText}>
              Las vueltas registradas aparecerán aquí.
            </Text>
          </View>
        ) : (
          <View style={styles.lapList}>
            {laps.map((lap) => (
              <View key={lap.id} style={styles.lapCard}>
                <View style={styles.lapBadge}>
                  <Text style={styles.lapBadgeText}>{lap.number}</Text>
                </View>
                <View style={styles.lapInfo}>
                  <Text style={styles.lapName}>Vuelta {lap.number}</Text>
                  <Text style={styles.lapMeta}>
                    Parcial {formatStopwatch(lap.splitMs)}
                  </Text>
                </View>
                <View style={styles.lapTotalGroup}>
                  <Text style={styles.lapTotalLabel}>Total</Text>
                  <Text style={styles.lapTotal}>
                    {formatStopwatch(lap.totalMs)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </>
  );

  return (
    <SafeAreaView
      style={styles.container}
      edges={onClose ? undefined : ['top', 'left', 'right']}
    >
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          {onClose ? (
            <TouchableOpacity
              style={styles.headerCloseButton}
              onPress={onClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Volver a la rutina"
            >
              <X size={22} color="#374151" strokeWidth={2.4} />
            </TouchableOpacity>
          ) : null}
          <Text style={styles.headerTitle}>Timer</Text>
        </View>
        <CoachEntryButton />
      </View>

      <View style={styles.tabList} accessibilityRole="tablist">
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => setMode('countdown')}
          activeOpacity={0.8}
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === 'countdown' }}
        >
          <Text
            style={[
              styles.tabText,
              mode === 'countdown' && styles.tabTextActive,
            ]}
          >
            Temporizador
          </Text>
          {mode === 'countdown' ? <View style={styles.tabIndicator} /> : null}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => setMode('stopwatch')}
          activeOpacity={0.8}
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === 'stopwatch' }}
        >
          <Text
            style={[
              styles.tabText,
              mode === 'stopwatch' && styles.tabTextActive,
            ]}
          >
            Cronómetro
          </Text>
          {mode === 'stopwatch' ? <View style={styles.tabIndicator} /> : null}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {mode === 'countdown' ? renderCountdown() : renderStopwatch()}
      </ScrollView>

      {presetEditorVisible ? (
        <Modal
          visible
          transparent
          animationType="slide"
          onRequestClose={() => {
            if (!presetSaving) {
              setPresetEditorVisible(false);
            }
          }}
        >
          <KeyboardAvoidingView
            style={styles.modalBackdrop}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    {editingPresetId ? 'Editar tiempo' : 'Crear tiempo'}
                  </Text>
                  <Text style={styles.modalSubtitle}>
                    {editingPresetId
                      ? 'Cambia la duración o el nombre.'
                      : 'Elige una duración y un nombre corto.'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setPresetEditorVisible(false)}
                  disabled={presetSaving}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar selector"
                >
                  <X size={22} color="#6b7280" />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Nombre</Text>
              <TextInput
                style={styles.nameInput}
                value={presetName}
                onChangeText={setPresetName}
                placeholder="Ej: Descanso"
                placeholderTextColor="#9ca3af"
                maxLength={20}
                editable={!presetSaving}
                returnKeyType="done"
                accessibilityLabel="Nombre del tiempo personalizado"
              />

              <View key={editorSession} style={styles.wheelsRow}>
                <WheelColumn
                  label="Horas"
                  values={HOUR_VALUES}
                  value={presetHours}
                  onChange={setPresetHours}
                />
                <WheelColumn
                  label="Minutos"
                  values={MINUTE_VALUES}
                  value={presetMinutes}
                  onChange={setPresetMinutes}
                />
                <WheelColumn
                  label="Segundos"
                  values={SECOND_VALUES}
                  value={presetSeconds}
                  onChange={setPresetSeconds}
                />
              </View>

              <Text style={styles.selectedDurationText}>
                Duración: {formatPresetDuration(draftDurationSeconds)}
              </Text>

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  (!presetDraftValid || presetSaving) &&
                    styles.saveButtonDisabled,
                ]}
                onPress={() => void handleSavePreset()}
                disabled={!presetDraftValid || presetSaving}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Guardar tiempo personalizado"
                accessibilityState={{
                  disabled: !presetDraftValid || presetSaving,
                }}
              >
                {presetSaving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : null}
                <Text style={styles.saveButtonText}>
                  {editingPresetId
                    ? 'Guardar cambios'
                    : customPresets.length >= MAX_CUSTOM_TIMER_PRESETS
                      ? 'Continuar para reemplazar'
                      : 'Guardar tiempo'}
                </Text>
              </TouchableOpacity>

              {editingPresetId ? (
                <TouchableOpacity
                  style={[
                    styles.deleteButton,
                    confirmingDelete && styles.deleteButtonConfirm,
                  ]}
                  onPress={() => void handleDeletePreset()}
                  disabled={presetSaving}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={
                    confirmingDelete
                      ? 'Confirmar eliminar tiempo personalizado'
                      : 'Eliminar tiempo personalizado'
                  }
                >
                  <Trash2
                    size={18}
                    color={confirmingDelete ? '#fff' : '#dc2626'}
                  />
                  <Text
                    style={[
                      styles.deleteButtonText,
                      confirmingDelete && styles.deleteButtonTextConfirm,
                    ]}
                  >
                    {confirmingDelete
                      ? 'Toca de nuevo para eliminar'
                      : 'Eliminar tiempo'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </KeyboardAvoidingView>
        </Modal>
      ) : null}

      {replacementVisible && pendingReplacement ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={cancelReplacement}
        >
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, styles.replacementCard]}>
              <Text style={styles.modalTitle}>Reemplazar un tiempo</Text>
              <Text style={styles.replacementDescription}>
                Ya tienes {MAX_CUSTOM_TIMER_PRESETS} tiempos guardados. Elige
                cuál reemplazar por “{pendingReplacement.name}”.
              </Text>

              <View style={styles.replacementList}>
                {customPresets.map((preset) => (
                  <TouchableOpacity
                    key={preset.id}
                    style={styles.replacementOption}
                    onPress={() => void handleReplacePreset(preset.id)}
                    disabled={presetSaving}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Reemplazar ${preset.name}`}
                  >
                    <View style={styles.replacementInfo}>
                      <Text style={styles.replacementName}>{preset.name}</Text>
                      <Text style={styles.replacementTime}>
                        {formatPresetDuration(preset.durationSeconds)}
                      </Text>
                    </View>
                    {presetSaving ? null : (
                      <Text style={styles.replaceAction}>Reemplazar</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>

              {presetSaving ? (
                <ActivityIndicator
                  style={styles.replacementLoader}
                  size="small"
                  color="#3b82f6"
                />
              ) : null}

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={cancelReplacement}
                disabled={presetSaving}
                accessibilityRole="button"
                accessibilityLabel="Volver al selector de tiempo"
              >
                <Text style={styles.cancelButtonText}>Volver</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}

export default function TimerScreen() {
  return <TimerExperience />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  tabList: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tabButton: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#2563eb',
    fontWeight: '600',
  },
  tabIndicator: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: -1,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#3b82f6',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
  },
  displayCard: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  displayLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 10,
  },
  timerDisplay: {
    fontSize: 58,
    lineHeight: 68,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: 1,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  stopwatchDisplay: {
    fontSize: 50,
    lineHeight: 60,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipSelected: {
    backgroundColor: '#dbeafe',
    borderColor: '#60a5fa',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  chipTextSelected: {
    color: '#1d4ed8',
    fontWeight: '600',
  },
  createChip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#d1d5db',
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: '#f9fafb',
  },
  createChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  createChipDisabled: {
    opacity: 0.55,
  },
  presetHintRow: {
    minHeight: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  helperText: {
    flex: 1,
    fontSize: 13,
    color: '#6b7280',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
  },
  primaryButton: {
    minHeight: 52,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    backgroundColor: '#3b82f6',
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  iconButton: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  stopwatchControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 24,
  },
  secondaryButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 13,
  },
  secondaryButtonText: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonDisabled: {
    borderColor: '#e5e7eb',
    backgroundColor: '#f3f4f6',
  },
  buttonDisabledText: {
    color: '#9ca3af',
  },
  lapsSection: {
    marginTop: 32,
  },
  lapsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  lapCount: {
    minWidth: 24,
    height: 24,
    textAlign: 'center',
    textAlignVertical: 'center',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 7,
    paddingTop: Platform.OS === 'ios' ? 5 : 3,
  },
  emptyLapsCard: {
    minHeight: 110,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    padding: 20,
  },
  emptyLapsText: {
    color: '#6b7280',
    fontSize: 14,
    textAlign: 'center',
  },
  lapList: {
    gap: 10,
  },
  lapCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    padding: 14,
  },
  lapBadge: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: '#dbeafe',
  },
  lapBadgeText: {
    color: '#1d4ed8',
    fontSize: 14,
    fontWeight: '700',
  },
  lapInfo: {
    flex: 1,
  },
  lapName: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
  },
  lapMeta: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  lapTotalGroup: {
    alignItems: 'flex-end',
  },
  lapTotalLabel: {
    color: '#9ca3af',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  lapTotal: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 3,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(17, 24, 39, 0.48)',
  },
  modalCard: {
    width: '100%',
    maxHeight: '94%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  modalTitle: {
    color: '#111827',
    fontSize: 22,
    fontWeight: '700',
  },
  modalSubtitle: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 4,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  inputLabel: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  nameInput: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    color: '#111827',
    fontSize: 16,
    paddingHorizontal: 14,
  },
  wheelsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
  },
  wheelColumn: {
    flex: 1,
    alignItems: 'center',
  },
  wheelLabel: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 7,
  },
  wheelViewport: {
    width: '100%',
    height: WHEEL_ITEM_HEIGHT * 3,
    overflow: 'hidden',
    borderRadius: 12,
    backgroundColor: '#f9fafb',
    position: 'relative',
  },
  wheelSelection: {
    position: 'absolute',
    zIndex: 0,
    top: WHEEL_ITEM_HEIGHT,
    left: 5,
    right: 5,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#93c5fd',
    backgroundColor: '#dbeafe',
  },
  wheelContent: {
    paddingVertical: WHEEL_ITEM_HEIGHT,
  },
  wheelItem: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelItemText: {
    color: '#9ca3af',
    fontSize: 19,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  wheelItemTextSelected: {
    color: '#1d4ed8',
    fontSize: 22,
    fontWeight: '700',
  },
  selectedDurationText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 14,
    fontVariant: ['tabular-nums'],
  },
  saveButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    backgroundColor: '#3b82f6',
    marginTop: 18,
    paddingHorizontal: 18,
  },
  saveButtonDisabled: {
    backgroundColor: '#bfdbfe',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  deleteButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
    marginTop: 10,
    paddingHorizontal: 18,
  },
  deleteButtonConfirm: {
    borderColor: '#dc2626',
    backgroundColor: '#dc2626',
  },
  deleteButtonText: {
    color: '#dc2626',
    fontSize: 15,
    fontWeight: '700',
  },
  deleteButtonTextConfirm: {
    color: '#fff',
  },
  replacementCard: {
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
  },
  replacementDescription: {
    color: '#6b7280',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  replacementList: {
    gap: 10,
    marginTop: 20,
  },
  replacementOption: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  replacementInfo: {
    flex: 1,
  },
  replacementName: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
  },
  replacementTime: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  replaceAction: {
    color: '#2563eb',
    fontSize: 13,
    fontWeight: '600',
  },
  replacementLoader: {
    marginTop: 16,
  },
  cancelButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    marginTop: 14,
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 15,
    fontWeight: '600',
  },
});
