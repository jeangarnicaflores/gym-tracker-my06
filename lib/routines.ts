const ROUTINE_COLOR_PALETTE = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#ef4444',
  '#14b8a6',
] as const;

const normalizeRoutineLetter = (name: string) => name.trim().toUpperCase();

export const getRoutineColor = (name: string) => {
  const normalizedName = normalizeRoutineLetter(name);
  const firstCharacter = normalizedName.charAt(0);
  const alphabetIndex = firstCharacter.charCodeAt(0) - 65;

  if (alphabetIndex < 0 || alphabetIndex > 25) {
    return '#6b7280';
  }

  return ROUTINE_COLOR_PALETTE[alphabetIndex % ROUTINE_COLOR_PALETTE.length];
};

export const getFirstAvailableRoutineLetter = (routineNames: string[]) => {
  const usedNames = new Set(routineNames.map(normalizeRoutineLetter));

  for (let index = 0; index < 26; index += 1) {
    const candidate = String.fromCharCode(65 + index);
    if (!usedNames.has(candidate)) return candidate;
  }

  return null;
};

export const getNextRoutineOrder = (orders: number[]) =>
  orders.length > 0 ? Math.max(...orders) + 1 : 1;
