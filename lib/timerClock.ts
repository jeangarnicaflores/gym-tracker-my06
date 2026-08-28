export const SECOND_MS = 1_000;

export const getCountdownRemainingMs = (
  deadlineMs: number,
  nowMs = Date.now()
) => Math.max(0, deadlineMs - nowMs);

export const getStopwatchElapsedMs = (
  accumulatedMs: number,
  startedAtMs: number | null,
  nowMs = Date.now()
) =>
  Math.max(
    0,
    accumulatedMs + (startedAtMs === null ? 0 : nowMs - startedAtMs)
  );

const padTwo = (value: number) => value.toString().padStart(2, '0');

export const formatCountdown = (remainingMs: number) => {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / SECOND_MS));
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}`;
  }

  return `${padTwo(minutes)}:${padTwo(seconds)}`;
};

export const formatPresetDuration = (durationSeconds: number) =>
  formatCountdown(Math.max(0, durationSeconds) * SECOND_MS);

export const formatStopwatch = (elapsedMs: number) => {
  const safeElapsedMs = Math.max(0, elapsedMs);
  const totalSeconds = Math.floor(safeElapsedMs / SECOND_MS);
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  const centiseconds = Math.floor((safeElapsedMs % SECOND_MS) / 10);
  const fraction = padTwo(centiseconds);

  if (hours > 0) {
    return `${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}.${fraction}`;
  }

  return `${padTwo(minutes)}:${padTwo(seconds)}.${fraction}`;
};
