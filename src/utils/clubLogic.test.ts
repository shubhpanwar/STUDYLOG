import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_LIMITS,
  computeLast7DaysStats,
  computeStreaks,
  filterAndSortTodos,
  formatFocusDuration,
  formatStreamWindowForTimezone,
  formatTimerClock,
  getMilestoneBadges,
  getStartOfWeekMonday,
  normalizeTodoItem,
  normalizeWeeklySchedule,
  sanitizeText,
  timezoneHHMMToUtc,
  toDateKey,
  toggleCheckInDate,
  utcTimeToTimezoneHHMM,
} from './clubLogic';

test('formatTimerClock formats mm:ss cleanly and clamps negatives', () => {
  assert.equal(formatTimerClock(90 * 60), '90:00');
  assert.equal(formatTimerClock(65), '01:05');
  assert.equal(formatTimerClock(0), '00:00');
  assert.equal(formatTimerClock(-10), '00:00');
});

test('formatFocusDuration formats hours and minutes', () => {
  assert.equal(formatFocusDuration(0), '0h 0m');
  assert.equal(formatFocusDuration(95), '1h 35m');
  assert.equal(formatFocusDuration(120), '2h 0m');
});

test('computeStreaks handles today, yesterday grace, and best run', () => {
  const today = new Date(2026, 11, 20); // Dec 20, 2026
  const active = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-19', '2026-12-20'];
  assert.deepEqual(computeStreaks(active, today), { current: 2, best: 4 });

  // Yesterday only still keeps current streak alive
  assert.deepEqual(computeStreaks(['2026-12-18', '2026-12-19'], today), { current: 2, best: 2 });

  // Stale days reset current streak to 0 while keeping best
  assert.deepEqual(computeStreaks(['2026-12-01', '2026-12-02', '2026-12-03'], today), {
    current: 0,
    best: 3,
  });
});

test('computeLast7DaysStats aggregates 7-day window and lifetime metrics', () => {
  const ref = new Date(2026, 11, 20);
  const stats = computeLast7DaysStats(
    {
      '2026-12-01': {
        dateKey: '2026-12-01',
        focusMinutes: 120,
        sessionsCompleted: 2,
        goalText: '',
        committedSessions: 3,
        lastRating: 4,
        takeaway: '',
        updatedAt: '2026-12-01T10:00:00.000Z',
      },
      '2026-12-19': {
        dateKey: '2026-12-19',
        focusMinutes: 50,
        sessionsCompleted: 1,
        goalText: '',
        committedSessions: 3,
        lastRating: 5,
        takeaway: '',
        updatedAt: '2026-12-19T10:00:00.000Z',
      },
      '2026-12-20': {
        dateKey: '2026-12-20',
        focusMinutes: 90,
        sessionsCompleted: 2,
        goalText: '',
        committedSessions: 3,
        lastRating: 5,
        takeaway: '',
        updatedAt: '2026-12-20T10:00:00.000Z',
      },
    },
    ref,
  );
  assert.equal(stats.days.length, 7);
  assert.equal(stats.totalMinutes, 140);
  assert.equal(stats.totalSessions, 3);
  assert.equal(stats.lifetimeMinutes, 260);
  assert.equal(stats.lifetimeSessions, 5);
  assert.equal(stats.currentStreak, 2);
});

test('getMilestoneBadges unlocks based on study thresholds', () => {
  const badges = getMilestoneBadges({
    lifetimeSessions: 3,
    bestStreak: 3,
    lifetimeMinutes: 180,
  });
  assert.equal(badges.length, 4);
  assert.equal(badges[0].title, 'Warm Mug');
  assert.equal(badges[0].unlocked, true);
  assert.equal(badges[1].title, 'Midnight Watch');
  assert.equal(badges[1].unlocked, true);
  assert.equal(badges[2].title, 'Lantern Keeper');
  assert.equal(badges[2].unlocked, false);
  assert.equal(badges[3].title, 'Keeper of the Library');
  assert.equal(badges[3].unlocked, false);
});

test('getStartOfWeekMonday returns Monday for Sunday dates', () => {
  const sunday = new Date(2026, 11, 20);
  assert.equal(toDateKey(getStartOfWeekMonday(sunday)), '2026-12-14');
});

test('formatStreamWindowForTimezone converts UTC slot cleanly', () => {
  const monday = new Date(2026, 11, 14);
  const res = formatStreamWindowForTimezone(
    monday,
    {
      dayOffset: 0,
      kind: 'live',
      title: 'Night study',
      startUtcHour: 15,
      startUtcMinute: 0,
      durationHours: 4,
    },
    'Asia/Kolkata',
  );
  assert.equal(res.weekday, 'Mon');
  assert.equal(res.subLabel, 'IST: 20:30–00:30');
});

test('sanitizeText and toggleCheckInDate respect blueprint bounds', () => {
  assert.equal(sanitizeText('  hello  ', 4), 'hell');
  const added = toggleCheckInDate(['2026-12-19'], '2026-12-20');
  assert.deepEqual(added, ['2026-12-19', '2026-12-20']);
  const removed = toggleCheckInDate(added, '2026-12-20');
  assert.deepEqual(removed, ['2026-12-19']);
  assert.equal(BLUEPRINT_LIMITS.checkInDatesMax, 366);
});

test('normalizeWeeklySchedule preserves 7 clamped slots and fills missing days', () => {
  const fallback = Array.from({ length: 7 }, (_, i) => ({
    dayOffset: i,
    kind: 'off' as const,
    title: `Day ${i}`,
    subtitle: 'Rest',
  }));
  const result = normalizeWeeklySchedule(
    [{ dayOffset: 0, kind: 'live', title: '  Deep Work  ', startUtcHour: 29, startUtcMinute: 30, durationHours: 99 }],
    fallback,
  );
  assert.equal(result.length, 7);
  assert.equal(result[0].title, 'Deep Work');
  assert.equal(result[0].startUtcHour, 23);
  assert.equal(result[0].durationHours, 16);
  assert.equal(result[1].title, 'Day 1');
});

test('utcTimeToTimezoneHHMM and timezoneHHMMToUtc round-trip in IST', () => {
  assert.equal(utcTimeToTimezoneHHMM(15, 0, 'Asia/Kolkata'), '20:30');
  assert.deepEqual(timezoneHHMMToUtc('20:30', 'Asia/Kolkata'), { hour: 15, minute: 0 });
  assert.deepEqual(timezoneHHMMToUtc('00:30', 'Asia/Kolkata'), { hour: 19, minute: 0 });
});

test('normalizeTodoItem validates fields and clamps invalid dates/priorities', () => {
  assert.equal(normalizeTodoItem({ id: 't1', text: '   ' }), null);
  const item = normalizeTodoItem({
    id: 'todo-1',
    text: '  Finish notes  ',
    completed: false,
    priority: 'urgent',
    dueDate: 'not-a-date',
  });
  assert.ok(item);
  assert.equal(item.text, 'Finish notes');
  assert.equal(item.priority, 'medium');
  assert.equal(item.dueDate, '');
});

test('filterAndSortTodos orders incomplete high-priority due items first', () => {
  const sample = [
    { id: '1', text: 'Done task', completed: true, priority: 'high' as const, dueDate: '2026-12-20', createdAt: '2026-12-20T01:00:00Z', updatedAt: '2026-12-20T01:00:00Z' },
    { id: '2', text: 'Low task', completed: false, priority: 'low' as const, dueDate: '', createdAt: '2026-12-20T02:00:00Z', updatedAt: '2026-12-20T02:00:00Z' },
    { id: '3', text: 'High task', completed: false, priority: 'high' as const, dueDate: '2026-12-22', createdAt: '2026-12-20T03:00:00Z', updatedAt: '2026-12-20T03:00:00Z' },
  ];
  assert.deepEqual(filterAndSortTodos(sample, 'all').map((t) => t.id), ['3', '2', '1']);
  assert.deepEqual(filterAndSortTodos(sample, 'active').map((t) => t.id), ['3', '2']);
  assert.deepEqual(filterAndSortTodos(sample, 'completed').map((t) => t.id), ['1']);
});
