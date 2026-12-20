import type {
  DailyStudyLog,
  MilestoneBadge,
  StreamSlotTemplate,
  TodoFilter,
  TodoItem,
  TodoPriority,
} from '../types/club';

export const BLUEPRINT_LIMITS = {
  nicknameMax: 40,
  goalTextMax: 300,
  takeawayMax: 500,
  songTitleMax: 100,
  songArtistMax: 100,
  habitTitleMax: 80,
  habitDescMax: 240,
  scheduleTitleMax: 60,
  scheduleSubtitleMax: 80,
  todoTextMax: 140,
  checkInDatesMax: 366,
  committedMin: 1,
  committedMax: 24,
  focusMinutesDailyMax: 1440,
  sessionsDailyMax: 100,
} as const;

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(base: Date, days: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function getStartOfWeekMonday(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const jsDay = copy.getDay(); // 0=Sun .. 6=Sat
  const diff = jsDay === 0 ? -6 : 1 - jsDay;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

export function getLastNDaysKeys(referenceDate: Date, count = 7): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    keys.push(toDateKey(addDays(referenceDate, -i)));
  }
  return keys;
}

export function formatShortDayLabel(dateKey: string): { weekday: string; dayNum: string } {
  const dt = parseDateKey(dateKey);
  return {
    weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }),
    dayNum: String(dt.getDate()),
  };
}

export function formatWeekRangeLabel(monday: Date): string {
  const sunday = addDays(monday, 6);
  const startStr = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endStr = sunday.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${startStr} – ${endStr}`;
}

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatFocusDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${hours}h ${mins}m`;
}

export function computeStreaks(activeDateKeys: string[], referenceDate: Date): {
  current: number;
  best: number;
} {
  const validSet = new Set(activeDateKeys.filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)));
  if (validSet.size === 0) {
    return { current: 0, best: 0 };
  }

  // Current streak: counts backward from today; if today not checked in yet, starts from yesterday
  let current = 0;
  const todayKey = toDateKey(referenceDate);
  const yesterdayKey = toDateKey(addDays(referenceDate, -1));
  let cursor: Date | null = null;
  if (validSet.has(todayKey)) {
    cursor = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  } else if (validSet.has(yesterdayKey)) {
    cursor = addDays(referenceDate, -1);
  }

  while (cursor && validSet.has(toDateKey(cursor))) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  // Best streak: sort all unique keys ascending and find longest consecutive run
  const sorted = Array.from(validSet).sort();
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const prevDate = parseDateKey(sorted[i - 1]);
    const nextExpected = toDateKey(addDays(prevDate, 1));
    if (sorted[i] === nextExpected) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  return { current, best };
}

export function computeLast7DaysStats(
  logsByDate: Record<string, DailyStudyLog>,
  referenceDate: Date,
): {
  days: { dateKey: string; weekday: string; dayNum: string; focusMinutes: number; sessions: number }[];
  totalMinutes: number;
  totalSessions: number;
  currentStreak: number;
  bestStreak: number;
  lifetimeMinutes: number;
  lifetimeSessions: number;
} {
  const keys = getLastNDaysKeys(referenceDate, 7);
  let totalMinutes = 0;
  let totalSessions = 0;

  const days = keys.map((dateKey) => {
    const log = logsByDate[dateKey];
    const focusMinutes = log?.focusMinutes ?? 0;
    const sessions = log?.sessionsCompleted ?? 0;
    totalMinutes += focusMinutes;
    totalSessions += sessions;
    const { weekday, dayNum } = formatShortDayLabel(dateKey);
    return { dateKey, weekday, dayNum, focusMinutes, sessions };
  });

  const activeKeys: string[] = [];
  let lifetimeMinutes = 0;
  let lifetimeSessions = 0;
  Object.values(logsByDate).forEach((log) => {
    lifetimeMinutes += log.focusMinutes;
    lifetimeSessions += log.sessionsCompleted;
    if (log.sessionsCompleted > 0 || log.focusMinutes > 0) {
      activeKeys.push(log.dateKey);
    }
  });

  const { current, best } = computeStreaks(activeKeys, referenceDate);
  return {
    days,
    totalMinutes,
    totalSessions,
    currentStreak: current,
    bestStreak: best,
    lifetimeMinutes,
    lifetimeSessions,
  };
}

export function getMilestoneBadges(
  totals: { lifetimeSessions: number; bestStreak: number; lifetimeMinutes: number },
): MilestoneBadge[] {
  const defs: Array<{
    id: string;
    title: string;
    requirementLabel: string;
    threshold: number;
    metric: 'sessions' | 'streak' | 'minutes';
  }> = [
    {
      id: 'sessions-1',
      title: 'Warm Mug',
      requirementLabel: 'Finish 1 focus session',
      threshold: 1,
      metric: 'sessions',
    },
    {
      id: 'streak-3',
      title: 'Midnight Watch',
      requirementLabel: 'Reach a 3-day study streak',
      threshold: 3,
      metric: 'streak',
    },
    {
      id: 'minutes-300',
      title: 'Lantern Keeper',
      requirementLabel: 'Log 5 hours (300m) of focus',
      threshold: 300,
      metric: 'minutes',
    },
    {
      id: 'sessions-15',
      title: 'Keeper of the Library',
      requirementLabel: 'Complete 15 focus sessions',
      threshold: 15,
      metric: 'sessions',
    },
  ];

  return defs.map((def) => {
    const currentValue =
      def.metric === 'sessions'
        ? totals.lifetimeSessions
        : def.metric === 'streak'
          ? totals.bestStreak
          : totals.lifetimeMinutes;
    return {
      ...def,
      currentValue,
      unlocked: currentValue >= def.threshold,
    };
  });
}

export function formatStreamWindowForTimezone(
  mondayDate: Date,
  slot: StreamSlotTemplate,
  targetIana: string,
): {
  dateKey: string;
  weekday: string;
  dayNum: string;
  timeRange: string;
  subLabel: string;
} {
  const dayDate = addDays(mondayDate, slot.dayOffset);
  const dateKey = toDateKey(dayDate);
  const weekday = dayDate.toLocaleDateString('en-US', { weekday: 'short' });
  const dayNum = String(dayDate.getDate());

  if (slot.kind === 'off') {
    return {
      dateKey,
      weekday,
      dayNum,
      timeRange: slot.subtitle || 'Will be back soon ♡',
      subLabel: '',
    };
  }

  if (slot.kind === 'all-day') {
    return {
      dateKey,
      weekday,
      dayNum,
      timeRange: slot.subtitle || 'Flexible start',
      subLabel: 'Host schedule day',
    };
  }

  const startUtc = new Date(
    Date.UTC(
      dayDate.getFullYear(),
      dayDate.getMonth(),
      dayDate.getDate(),
      slot.startUtcHour ?? 15,
      slot.startUtcMinute ?? 0,
      0,
    ),
  );
  const endUtc = new Date(startUtc.getTime() + (slot.durationHours ?? 4) * 60 * 60 * 1000);

  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: targetIana,
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
  const hostFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return {
    dateKey,
    weekday,
    dayNum,
    timeRange: `${fmt.format(startUtc)} to ${fmt.format(endUtc)}`,
    subLabel: `IST: ${hostFmt.format(startUtc)}–${hostFmt.format(endUtc)}`,
  };
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function toggleCheckInDate(dates: string[], dateKey: string): string[] {
  const hasDate = dates.includes(dateKey);
  const next = hasDate ? dates.filter((d) => d !== dateKey) : [...dates, dateKey];
  return Array.from(new Set(next)).sort().slice(-BLUEPRINT_LIMITS.checkInDatesMax);
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function normalizeWeeklySchedule(
  raw: unknown,
  fallback: StreamSlotTemplate[],
): StreamSlotTemplate[] {
  const arr = Array.isArray(raw) ? raw : [];
  return fallback.map((base, idx) => {
    const candidate = arr.find(
      (item): item is Partial<StreamSlotTemplate> =>
        typeof item === 'object' && item !== null && (item as { dayOffset?: unknown }).dayOffset === idx,
    );
    if (!candidate) return { ...base };

    const kind =
      candidate.kind === 'live' || candidate.kind === 'all-day' || candidate.kind === 'off'
        ? candidate.kind
        : base.kind;
    const title = sanitizeText(String(candidate.title ?? base.title), BLUEPRINT_LIMITS.scheduleTitleMax) || base.title;
    const subtitle = sanitizeText(
      String(candidate.subtitle ?? base.subtitle ?? ''),
      BLUEPRINT_LIMITS.scheduleSubtitleMax,
    );

    if (kind === 'live') {
      const startUtcHour = clampInt(Number(candidate.startUtcHour ?? base.startUtcHour ?? 15), 0, 23);
      const startUtcMinute = clampInt(Number(candidate.startUtcMinute ?? base.startUtcMinute ?? 0), 0, 59);
      const durationRaw = Number(candidate.durationHours ?? base.durationHours ?? 4);
      const durationHours = Number.isFinite(durationRaw)
        ? Math.max(0.5, Math.min(16, Math.round(durationRaw * 2) / 2))
        : 4;
      return { dayOffset: idx, kind, title, startUtcHour, startUtcMinute, durationHours };
    }

    return {
      dayOffset: idx,
      kind,
      title,
      subtitle: subtitle || (kind === 'all-day' ? 'Flexible start' : 'Rest day'),
    };
  });
}

function getTimezoneOffsetMinutes(utcDate: Date, iana: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: iana,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(utcDate);
  const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtcMs = Date.UTC(pick('year'), pick('month') - 1, pick('day'), pick('hour'), pick('minute'), 0);
  return Math.round((asUtcMs - utcDate.getTime()) / 60000);
}

export function utcTimeToTimezoneHHMM(hour: number, minute: number, targetIana: string): string {
  const refUtc = new Date(Date.UTC(2026, 11, 14, clampInt(hour, 0, 23), clampInt(minute, 0, 59), 0));
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: targetIana,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(refUtc);
  const h = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const m = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
}

export function timezoneHHMMToUtc(
  hhmm: string,
  targetIana: string,
): { hour: number; minute: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  const localHour = match ? clampInt(Number(match[1]), 0, 23) : 15;
  const localMinute = match ? clampInt(Number(match[2]), 0, 59) : 0;
  const approxUtc = new Date(Date.UTC(2026, 11, 14, localHour, localMinute, 0));
  const offsetMinutes = getTimezoneOffsetMinutes(approxUtc, targetIana);
  const totalUtcMinutes = ((localHour * 60 + localMinute - offsetMinutes) % 1440 + 1440) % 1440;
  return {
    hour: Math.floor(totalUtcMinutes / 60),
    minute: totalUtcMinutes % 60,
  };
}

const PRIORITY_RANK: Record<TodoPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function normalizeTodoItem(raw: unknown): TodoItem | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 128) : '';
  const text = sanitizeText(String(obj.text ?? ''), BLUEPRINT_LIMITS.todoTextMax);
  if (!id || !text) return null;

  const priority: TodoPriority =
    obj.priority === 'high' || obj.priority === 'low' || obj.priority === 'medium'
      ? obj.priority
      : 'medium';
  const rawDue = typeof obj.dueDate === 'string' ? obj.dueDate.trim() : '';
  const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDue) ? rawDue : '';
  const nowIso = new Date().toISOString();

  return {
    id,
    text,
    completed: Boolean(obj.completed),
    priority,
    dueDate,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : nowIso,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : nowIso,
  };
}

export function filterAndSortTodos(items: TodoItem[], filter: TodoFilter): TodoItem[] {
  const filtered = items.filter((item) => {
    if (filter === 'active') return !item.completed;
    if (filter === 'completed') return item.completed;
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (PRIORITY_RANK[a.priority] !== PRIORITY_RANK[b.priority]) {
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    }
    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}
