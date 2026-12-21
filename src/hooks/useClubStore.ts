import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutAccount,
  testConnection,
} from '../lib/firebase';
import { DEFAULT_WEEKLY_SCHEDULE } from '../data/clubData';
import type {
  ChallengeId,
  DailyStudyLog,
  HabitEntry,
  PersonalHabit,
  StreamSlotTemplate,
  TodoItem,
  TodoPriority,
} from '../types/club';
import {
  BLUEPRINT_LIMITS,
  clampInt,
  computeStreaks,
  normalizeTodoItem,
  normalizeWeeklySchedule,
  sanitizeText,
  toDateKey,
  toggleCheckInDate,
} from '../utils/clubLogic';

const LS_KEYS = {
  dailyLogs: 'shubh_study_club_daily_logs_v1',
  personalHabits: 'shubh_study_club_personal_habits_v1',
  guestHabitEntries: 'shubh_study_club_habit_entries_v1',
  timezone: 'shubh_study_club_timezone_v1',
  weeklySchedule: 'shubh_world_weekly_schedule_v1',
  todos: 'shubh_world_todos_v1',
} as const;

const ADMIN_EMAIL = 'shubhpanwar477@gmail.com';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function makeEmptyDailyLog(dateKey: string): DailyStudyLog {
  return {
    dateKey,
    focusMinutes: 0,
    sessionsCompleted: 0,
    goalText: '',
    goalCompleted: false,
    committedSessions: 3,
    lastRating: 0,
    takeaway: '',
    reflectionCompleted: false,
    updatedAt: new Date().toISOString(),
  };
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function useClubStore() {
  const todayKey = toDateKey(new Date());

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [dailyLogs, setDailyLogs] = useState<Record<string, DailyStudyLog>>(() =>
    readJson<Record<string, DailyStudyLog>>(LS_KEYS.dailyLogs, {}),
  );
  const [personalHabits, setPersonalHabits] = useState<PersonalHabit[]>(() =>
    readJson<PersonalHabit[]>(LS_KEYS.personalHabits, []),
  );

  const [cloudHabitEntries, setCloudHabitEntries] = useState<HabitEntry[]>([]);
  const [guestHabitEntries, setGuestHabitEntries] = useState<HabitEntry[]>(() =>
    readJson<HabitEntry[]>(LS_KEYS.guestHabitEntries, []).filter(
      (e) => e.challengeId === 'daily-focus',
    ),
  );
  const [weeklySchedule, setWeeklySchedule] = useState<StreamSlotTemplate[]>(() =>
    normalizeWeeklySchedule(
      readJson<unknown>(LS_KEYS.weeklySchedule, null),
      DEFAULT_WEEKLY_SCHEDULE,
    ),
  );
  const [todos, setTodos] = useState<TodoItem[]>(() => {
    const raw = readJson<unknown[]>(LS_KEYS.todos, []);
    if (!Array.isArray(raw)) return [];
    return raw.map(normalizeTodoItem).filter((item): item is TodoItem => item !== null);
  });

  const [timezone, setTimezoneState] = useState<string>(() => {
    const saved = readJson<string>(LS_KEYS.timezone, '');
    if (saved) return saved;
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) return detected;
    } catch {
      // Fallback below
    }
    return 'Asia/Kolkata';
  });

  const [publicLoading, setPublicLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const noteDebounceRef = useRef<number | null>(null);

  const flashNotice = useCallback((msg: string) => {
    setSyncNotice(msg);
    window.setTimeout(() => {
      setSyncNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const isAdmin = Boolean(user?.emailVerified && user.email === ADMIN_EMAIL);

  // Persist guest/local copies
  useEffect(() => {
    writeJson(LS_KEYS.dailyLogs, dailyLogs);
  }, [dailyLogs]);

  useEffect(() => {
    writeJson(LS_KEYS.personalHabits, personalHabits);
  }, [personalHabits]);

  useEffect(() => {
    writeJson(LS_KEYS.guestHabitEntries, guestHabitEntries);
  }, [guestHabitEntries]);

  useEffect(() => {
    writeJson(LS_KEYS.timezone, timezone);
  }, [timezone]);

  useEffect(() => {
    writeJson(LS_KEYS.weeklySchedule, weeklySchedule);
  }, [weeklySchedule]);

  useEffect(() => {
    writeJson(LS_KEYS.todos, todos);
  }, [todos]);

  // Startup connectivity check + public Daily Focus habit board & schedule reads
  useEffect(() => {
    void testConnection();
    let cancelled = false;

    async function loadPublicData() {
      try {
        const [habitsSnap, scheduleSnap] = await Promise.all([
          getDocs(query(collection(db, 'habitEntries'), where('total', '>=', 0), limit(50))),
          getDoc(doc(db, 'schedules', 'weekly')),
        ]);

        if (cancelled) return;

        if (scheduleSnap.exists()) {
          const data = scheduleSnap.data();
          setWeeklySchedule(normalizeWeeklySchedule(data.slots, DEFAULT_WEEKLY_SCHEDULE));
        }

        const nextHabits: HabitEntry[] = [];
        habitsSnap.forEach((d) => {
          const data = d.data();
          if (data.challengeId !== 'daily-focus') return;
          nextHabits.push({
            id: d.id,
            ownerId: String(data.ownerId || ''),
            challengeId: 'daily-focus',
            nickname: String(data.nickname || ''),
            checkInDates: Array.isArray(data.checkInDates) ? (data.checkInDates as string[]) : [],
            streak: Number(data.streak) || 0,
            total: Number(data.total) || 0,
            updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          });
        });
        setCloudHabitEntries(nextHabits);
      } catch (err) {
        console.warn('Public Firestore load skipped or failed:', err);
      } finally {
        if (!cancelled) setPublicLoading(false);
      }
    }

    void loadPublicData();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auth listener + signed-in private user sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser || !nextUser.emailVerified) {
        return;
      }

      try {
        const uid = nextUser.uid;
        const [profileSnap, logsSnap, habitsSnap, todosSnap] = await Promise.all([
          getDoc(doc(db, 'users', uid)),
          getDocs(
            query(
              collection(db, 'users', uid, 'dailyLogs'),
              where('ownerId', '==', uid),
              limit(60),
            ),
          ),
          getDocs(
            query(
              collection(db, 'users', uid, 'personalHabits'),
              where('ownerId', '==', uid),
              limit(30),
            ),
          ),
          getDocs(
            query(
              collection(db, 'users', uid, 'todos'),
              where('ownerId', '==', uid),
              limit(100),
            ),
          ),
        ]);

        if (profileSnap.exists()) {
          const p = profileSnap.data();
          if (typeof p.timezone === 'string' && p.timezone.length > 0) {
            setTimezoneState(p.timezone);
          }
        } else {
          await setDoc(doc(db, 'users', uid), {
            ownerId: uid,
            displayName: sanitizeText(nextUser.displayName || 'Member', 60) || 'Member',
            timezone,
            updatedAt: serverTimestamp(),
          });
        }

        if (!logsSnap.empty) {
          const cloudLogs: Record<string, DailyStudyLog> = {};
          logsSnap.forEach((d) => {
            const data = d.data();
            cloudLogs[d.id] = {
              dateKey: String(data.dateKey || d.id),
              focusMinutes: Number(data.focusMinutes) || 0,
              sessionsCompleted: Number(data.sessionsCompleted) || 0,
              goalText: String(data.goalText || ''),
              goalCompleted: Boolean(data.goalCompleted),
              committedSessions: Number(data.committedSessions) || 3,
              lastRating: Number(data.lastRating) || 0,
              takeaway: String(data.takeaway || ''),
              reflectionCompleted: Boolean(data.reflectionCompleted),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          });
          setDailyLogs((prev) => ({ ...prev, ...cloudLogs }));
        }

        if (!habitsSnap.empty) {
          const loaded: PersonalHabit[] = [];
          habitsSnap.forEach((d) => {
            const data = d.data();
            loaded.push({
              id: d.id,
              title: String(data.title || ''),
              description: String(data.description || ''),
              checkInDates: Array.isArray(data.checkInDates) ? (data.checkInDates as string[]) : [],
              updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            });
          });
          setPersonalHabits(loaded);
        }

        if (!todosSnap.empty) {
          const loadedTodos: TodoItem[] = [];
          todosSnap.forEach((d) => {
            const data = d.data();
            const normalized = normalizeTodoItem({
              id: d.id,
              text: data.text,
              completed: data.completed,
              priority: data.priority,
              dueDate: data.dueDate,
              createdAt: data.createdAt?.toDate?.()?.toISOString?.(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString?.(),
            });
            if (normalized) loadedTodos.push(normalized);
          });
          setTodos(loadedTodos);
        }
      } catch (err) {
        console.warn('Private Firestore sync error:', err);
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
      flashNotice('Signed in — syncing Shubh’s World across devices.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in was canceled or unavailable.');
    } finally {
      setIsSigningIn(false);
    }
  }, [flashNotice]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutAccount();
      flashNotice('Signed out — local guest mode is active.');
    } catch (err) {
      console.warn('Sign-out failed:', err);
    }
  }, [flashNotice]);

  // Helper to persist a single daily log doc to Firestore when signed in
  const persistDailyLogCloud = useCallback(
    async (log: DailyStudyLog) => {
      if (!user || !user.emailVerified) return;
      const path = `users/${user.uid}/dailyLogs/${log.dateKey}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'dailyLogs', log.dateKey), {
          ownerId: user.uid,
          dateKey: log.dateKey,
          focusMinutes: clampInt(log.focusMinutes, 0, BLUEPRINT_LIMITS.focusMinutesDailyMax),
          sessionsCompleted: clampInt(log.sessionsCompleted, 0, BLUEPRINT_LIMITS.sessionsDailyMax),
          goalText: sanitizeText(log.goalText, BLUEPRINT_LIMITS.goalTextMax),
          goalCompleted: Boolean(log.goalCompleted),
          committedSessions: clampInt(
            log.committedSessions,
            BLUEPRINT_LIMITS.committedMin,
            BLUEPRINT_LIMITS.committedMax,
          ),
          lastRating: clampInt(log.lastRating, 0, 5),
          takeaway: sanitizeText(log.takeaway, BLUEPRINT_LIMITS.takeawayMax),
          reflectionCompleted: Boolean(log.reflectionCompleted),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [user],
  );

  // Merge habit entries (cloud + guest local entries when not signed in)
  const allHabitEntries = useMemo<HabitEntry[]>(() => {
    if (user?.emailVerified) return cloudHabitEntries;
    return [...guestHabitEntries, ...cloudHabitEntries];
  }, [cloudHabitEntries, guestHabitEntries, user]);

  const todayLog = useMemo<DailyStudyLog>(
    () => dailyLogs[todayKey] || makeEmptyDailyLog(todayKey),
    [dailyLogs, todayKey],
  );

  const setTimezone = useCallback(
    async (iana: string) => {
      setTimezoneState(iana);
      if (user?.emailVerified) {
        const path = `users/${user.uid}`;
        try {
          await setDoc(
            doc(db, 'users', user.uid),
            {
              ownerId: user.uid,
              displayName: sanitizeText(user.displayName || 'Member', 60) || 'Member',
              timezone: sanitizeText(iana, 64),
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [user],
  );

  const recordCompletedSession = useCallback(
    async (minutesCompleted: number) => {
      const cleanMins = clampInt(minutesCompleted, 1, 240);
      let nextLog: DailyStudyLog | null = null;
      setDailyLogs((prev) => {
        const current = prev[todayKey] || makeEmptyDailyLog(todayKey);
        const updated: DailyStudyLog = {
          ...current,
          focusMinutes: Math.min(BLUEPRINT_LIMITS.focusMinutesDailyMax, current.focusMinutes + cleanMins),
          sessionsCompleted: Math.min(BLUEPRINT_LIMITS.sessionsDailyMax, current.sessionsCompleted + 1),
          updatedAt: new Date().toISOString(),
        };
        nextLog = updated;
        return { ...prev, [todayKey]: updated };
      });
      flashNotice(`Logged ${cleanMins}m focus session.`);
      if (nextLog) {
        await persistDailyLogCloud(nextLog);
      }
    },
    [flashNotice, persistDailyLogCloud, todayKey],
  );

  const updateTodayLogFields = useCallback(
    (
      patch: Partial<
        Pick<
          DailyStudyLog,
          | 'goalText'
          | 'goalCompleted'
          | 'committedSessions'
          | 'lastRating'
          | 'takeaway'
          | 'reflectionCompleted'
        >
      >,
    ) => {
      let nextLog: DailyStudyLog | null = null;
      setDailyLogs((prev) => {
        const current = prev[todayKey] || makeEmptyDailyLog(todayKey);
        const updated: DailyStudyLog = {
          ...current,
          goalText:
            patch.goalText !== undefined
              ? patch.goalText.slice(0, BLUEPRINT_LIMITS.goalTextMax)
              : current.goalText,
          goalCompleted:
            patch.goalCompleted !== undefined ? patch.goalCompleted : Boolean(current.goalCompleted),
          committedSessions:
            patch.committedSessions !== undefined
              ? clampInt(
                  patch.committedSessions,
                  BLUEPRINT_LIMITS.committedMin,
                  BLUEPRINT_LIMITS.committedMax,
                )
              : current.committedSessions,
          lastRating:
            patch.lastRating !== undefined ? clampInt(patch.lastRating, 0, 5) : current.lastRating,
          takeaway:
            patch.takeaway !== undefined
              ? patch.takeaway.slice(0, BLUEPRINT_LIMITS.takeawayMax)
              : current.takeaway,
          reflectionCompleted:
            patch.reflectionCompleted !== undefined
              ? patch.reflectionCompleted
              : Boolean(current.reflectionCompleted),
          updatedAt: new Date().toISOString(),
        };
        nextLog = updated;
        return { ...prev, [todayKey]: updated };
      });

      if (user?.emailVerified && nextLog) {
        const toSave = nextLog;
        if (noteDebounceRef.current !== null) {
          window.clearTimeout(noteDebounceRef.current);
        }
        noteDebounceRef.current = window.setTimeout(() => {
          void persistDailyLogCloud(toSave);
        }, 1100);
      }
    },
    [persistDailyLogCloud, todayKey, user],
  );

  const joinHabitChallenge = useCallback(
    async (challengeId: ChallengeId, rawNickname: string) => {
      const nickname = sanitizeText(rawNickname, BLUEPRINT_LIMITS.nicknameMax);
      if (!nickname) return;

      const ownerId = user?.emailVerified ? user.uid : 'guest';
      const entryId = user?.emailVerified ? `${challengeId}-${user.uid}` : generateId(`guest-${challengeId}`);
      const newEntry: HabitEntry = {
        id: entryId,
        ownerId,
        challengeId,
        nickname,
        checkInDates: [],
        streak: 0,
        total: 0,
        updatedAt: new Date().toISOString(),
      };

      if (!user || !user.emailVerified) {
        setGuestHabitEntries((prev) => [
          newEntry,
          ...prev.filter((e) => !(e.challengeId === challengeId && e.ownerId === 'guest')),
        ]);
        flashNotice('Joined Daily Focus on this device.');
        return;
      }

      const path = `habitEntries/${entryId}`;
      try {
        await setDoc(doc(db, 'habitEntries', entryId), {
          ownerId: user.uid,
          challengeId,
          nickname,
          checkInDates: [],
          streak: 0,
          total: 0,
          updatedAt: serverTimestamp(),
        });
        setCloudHabitEntries((prev) => [
          newEntry,
          ...prev.filter((e) => e.id !== entryId),
        ]);
        flashNotice('Joined Daily Focus.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [flashNotice, user],
  );

  const toggleHabitCheckIn = useCallback(
    async (entryId: string, dateKey: string) => {
      const source = user?.emailVerified ? cloudHabitEntries : guestHabitEntries;
      const target = source.find((e) => e.id === entryId);
      if (!target) return;

      const nextDates = toggleCheckInDate(target.checkInDates, dateKey);
      const { current } = computeStreaks(nextDates, new Date());
      const updated: HabitEntry = {
        ...target,
        checkInDates: nextDates,
        streak: current,
        total: nextDates.length,
        updatedAt: new Date().toISOString(),
      };

      if (!user || !user.emailVerified) {
        setGuestHabitEntries((prev) => prev.map((e) => (e.id === entryId ? updated : e)));
        return;
      }

      const path = `habitEntries/${entryId}`;
      try {
        await setDoc(doc(db, 'habitEntries', entryId), {
          ownerId: target.ownerId,
          challengeId: target.challengeId,
          nickname: target.nickname,
          checkInDates: nextDates,
          streak: current,
          total: nextDates.length,
          updatedAt: serverTimestamp(),
        });
        setCloudHabitEntries((prev) => prev.map((e) => (e.id === entryId ? updated : e)));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [cloudHabitEntries, guestHabitEntries, user],
  );

  const removeHabitEntry = useCallback(
    async (entryId: string) => {
      if (!user || !user.emailVerified) {
        setGuestHabitEntries((prev) => prev.filter((e) => e.id !== entryId));
        return;
      }
      const path = `habitEntries/${entryId}`;
      try {
        await deleteDoc(doc(db, 'habitEntries', entryId));
        setCloudHabitEntries((prev) => prev.filter((e) => e.id !== entryId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user],
  );

  const addPersonalHabit = useCallback(
    async (rawTitle: string, rawDescription: string) => {
      const title = sanitizeText(rawTitle, BLUEPRINT_LIMITS.habitTitleMax);
      if (!title) return;
      const description = sanitizeText(rawDescription, BLUEPRINT_LIMITS.habitDescMax);
      const id = generateId('habit');
      const next: PersonalHabit = {
        id,
        title,
        description,
        checkInDates: [],
        updatedAt: new Date().toISOString(),
      };
      setPersonalHabits((prev) => [next, ...prev]);

      if (user?.emailVerified) {
        const path = `users/${user.uid}/personalHabits/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'personalHabits', id), {
            ownerId: user.uid,
            title,
            description,
            checkInDates: [],
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [user],
  );

  const togglePersonalHabitDate = useCallback(
    async (habitId: string, dateKey: string) => {
      const target = personalHabits.find((h) => h.id === habitId);
      if (!target) return;
      const nextDates = toggleCheckInDate(target.checkInDates, dateKey);
      const updated: PersonalHabit = {
        ...target,
        checkInDates: nextDates,
        updatedAt: new Date().toISOString(),
      };
      setPersonalHabits((prev) => prev.map((h) => (h.id === habitId ? updated : h)));

      if (user?.emailVerified) {
        const path = `users/${user.uid}/personalHabits/${habitId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'personalHabits', habitId), {
            ownerId: user.uid,
            title: updated.title,
            description: updated.description,
            checkInDates: nextDates,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [personalHabits, user],
  );

  const deletePersonalHabit = useCallback(
    async (habitId: string) => {
      setPersonalHabits((prev) => prev.filter((h) => h.id !== habitId));
      if (user?.emailVerified) {
        const path = `users/${user.uid}/personalHabits/${habitId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'personalHabits', habitId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [user],
  );

  const saveWeeklySchedule = useCallback(
    async (nextSlots: StreamSlotTemplate[]) => {
      const normalized = normalizeWeeklySchedule(nextSlots, DEFAULT_WEEKLY_SCHEDULE);
      setWeeklySchedule(normalized);

      if (!isAdmin) {
        flashNotice('Schedule saved on this device.');
        return;
      }

      const path = 'schedules/weekly';
      try {
        await setDoc(doc(db, 'schedules', 'weekly'), {
          slots: normalized,
          updatedAt: serverTimestamp(),
        });
        flashNotice('Schedule published to Shubh’s World.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [flashNotice, isAdmin],
  );

  const resetWeeklySchedule = useCallback(async () => {
    await saveWeeklySchedule(DEFAULT_WEEKLY_SCHEDULE);
  }, [saveWeeklySchedule]);

  const addTodo = useCallback(
    async (rawText: string, priority: TodoPriority, rawDueDate: string) => {
      const cleanText = sanitizeText(rawText, BLUEPRINT_LIMITS.todoTextMax);
      if (!cleanText) return;
      const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDueDate) ? rawDueDate : '';
      const id = generateId('todo');
      const nowIso = new Date().toISOString();
      const next: TodoItem = {
        id,
        text: cleanText,
        completed: false,
        priority,
        dueDate,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setTodos((prev) => [next, ...prev]);

      if (user?.emailVerified) {
        const path = `users/${user.uid}/todos/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'todos', id), {
            ownerId: user.uid,
            text: cleanText,
            completed: false,
            priority,
            dueDate,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [user],
  );

  const toggleTodo = useCallback(
    async (todoId: string) => {
      let updatedItem: TodoItem | null = null;
      setTodos((prev) =>
        prev.map((item) => {
          if (item.id !== todoId) return item;
          updatedItem = {
            ...item,
            completed: !item.completed,
            updatedAt: new Date().toISOString(),
          };
          return updatedItem;
        }),
      );

      if (user?.emailVerified && updatedItem) {
        const toSave = updatedItem as TodoItem;
        const path = `users/${user.uid}/todos/${todoId}`;
        try {
          await setDoc(
            doc(db, 'users', user.uid, 'todos', todoId),
            {
              ownerId: user.uid,
              text: toSave.text,
              completed: toSave.completed,
              priority: toSave.priority,
              dueDate: toSave.dueDate,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [user],
  );

  const updateTodo = useCallback(
    async (
      todoId: string,
      patch: Partial<Pick<TodoItem, 'text' | 'priority' | 'dueDate'>>,
    ) => {
      let updatedItem: TodoItem | null = null;
      setTodos((prev) =>
        prev.map((item) => {
          if (item.id !== todoId) return item;
          const cleanText =
            patch.text !== undefined
              ? sanitizeText(patch.text, BLUEPRINT_LIMITS.todoTextMax) || item.text
              : item.text;
          const cleanDue =
            patch.dueDate !== undefined
              ? /^\d{4}-\d{2}-\d{2}$/.test(patch.dueDate)
                ? patch.dueDate
                : ''
              : item.dueDate;
          updatedItem = {
            ...item,
            text: cleanText,
            priority: patch.priority ?? item.priority,
            dueDate: cleanDue,
            updatedAt: new Date().toISOString(),
          };
          return updatedItem;
        }),
      );

      if (user?.emailVerified && updatedItem) {
        const toSave = updatedItem as TodoItem;
        const path = `users/${user.uid}/todos/${todoId}`;
        try {
          await setDoc(
            doc(db, 'users', user.uid, 'todos', todoId),
            {
              ownerId: user.uid,
              text: toSave.text,
              completed: toSave.completed,
              priority: toSave.priority,
              dueDate: toSave.dueDate,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [user],
  );

  const deleteTodo = useCallback(
    async (todoId: string) => {
      setTodos((prev) => prev.filter((item) => item.id !== todoId));
      if (user?.emailVerified) {
        const path = `users/${user.uid}/todos/${todoId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'todos', todoId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [user],
  );

  const clearCompletedTodos = useCallback(async () => {
    const completedIds = todos.filter((item) => item.completed).map((item) => item.id);
    if (completedIds.length === 0) return;
    setTodos((prev) => prev.filter((item) => !item.completed));
    if (user?.emailVerified) {
      await Promise.all(
        completedIds.map(async (todoId) => {
          const path = `users/${user.uid}/todos/${todoId}`;
          try {
            await deleteDoc(doc(db, 'users', user.uid, 'todos', todoId));
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, path);
          }
        }),
      );
    }
    flashNotice('Cleared completed tasks.');
  }, [flashNotice, todos, user]);

  return {
    user,
    authReady,
    isAdmin,
    isSigningIn,
    authError,
    syncNotice,
    publicLoading,
    todayKey,
    todayLog,
    dailyLogs,
    personalHabits,
    habitEntries: allHabitEntries,
    weeklySchedule,
    todos,
    timezone,
    setTimezone,
    saveWeeklySchedule,
    resetWeeklySchedule,
    addTodo,
    toggleTodo,
    updateTodo,
    deleteTodo,
    clearCompletedTodos,
    handleSignIn,
    handleSignOut,
    recordCompletedSession,
    updateTodayLogFields,
    joinHabitChallenge,
    toggleHabitCheckIn,
    removeHabitEntry,
    addPersonalHabit,
    togglePersonalHabitDate,
    deletePersonalHabit,
  };
}
