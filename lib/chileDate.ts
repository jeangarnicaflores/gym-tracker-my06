const CHILE_TIME_ZONE = 'America/Santiago';

export type ChileWeekDay = {
  dateString: string;
  day: number;
  isToday: boolean;
};

const pad2 = (value: number) => String(value).padStart(2, '0');

const buildDateString = (year: number, month: number, day: number) =>
  `${year}-${pad2(month)}-${pad2(day)}`;

const parseDateString = (dateString: string) => {
  const [year, month, day] = dateString.split('-').map(Number);
  return { year, month, day };
};

const getChileDateParts = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: CHILE_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  const dateString = buildDateString(year, month, day);

  return {
    year,
    month,
    day,
    dateString,
    jsDay: new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay(),
  };
};

export const getChileDateString = (date = new Date()) =>
  getChileDateParts(date).dateString;

export const addDaysToDateString = (dateString: string, days: number) => {
  const { year, month, day } = parseDateString(dateString);
  const date = new Date(Date.UTC(year, month - 1, day + days, 12));

  return buildDateString(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate()
  );
};

export const getChileWeekRange = (date = new Date()) => {
  const today = getChileDateParts(date);
  const diffToMonday = today.jsDay === 0 ? -6 : 1 - today.jsDay;
  const startDateString = addDaysToDateString(today.dateString, diffToMonday);
  const endDateString = addDaysToDateString(startDateString, 6);

  return { startDateString, endDateString, todayDateString: today.dateString };
};

export const getChileWeekDays = (date = new Date()): ChileWeekDay[] => {
  const { startDateString, todayDateString } = getChileWeekRange(date);

  return Array.from({ length: 7 }, (_, index) => {
    const dateString = addDaysToDateString(startDateString, index);
    const { day } = parseDateString(dateString);

    return {
      dateString,
      day,
      isToday: dateString === todayDateString,
    };
  });
};

export const formatChileDate = (dateString: string) => {
  const { year, month, day } = parseDateString(dateString);
  const date = new Date(Date.UTC(year, month - 1, day, 12));

  return new Intl.DateTimeFormat('es-CL', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
};
