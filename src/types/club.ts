export type ChallengeId = 'daily-focus';

export type TimerMode = 'focus' | 'break';

export interface DailyStudyLog {
  dateKey: string;
  focusMinutes: number;
  sessionsCompleted: number;
  goalText: string;
  goalCompleted?: boolean;
  committedSessions: number;
  lastRating: number;
  takeaway: string;
  reflectionCompleted?: boolean;
  updatedAt: string;
}

export interface PersonalHabit {
  id: string;
  title: string;
  description: string;
  checkInDates: string[];
  updatedAt: string;
}

export interface HabitEntry {
  id: string;
  ownerId: string;
  challengeId: ChallengeId;
  nickname: string;
  checkInDates: string[];
  streak: number;
  total: number;
  updatedAt: string;
}

export interface TimerPreset {
  id: string;
  label: string;
  focusMinutes: number;
  breakMinutes: number;
}

export interface StreamSlotTemplate {
  dayOffset: number; // 0 = Mon .. 6 = Sun
  kind: 'live' | 'all-day' | 'off';
  title: string;
  subtitle?: string;
  startUtcHour?: number;
  startUtcMinute?: number;
  durationHours?: number;
}

export interface MilestoneBadge {
  id: string;
  title: string;
  requirementLabel: string;
  threshold: number;
  metric: 'sessions' | 'streak' | 'minutes';
  currentValue: number;
  unlocked: boolean;
}

export interface StudyTip {
  id: string;
  title: string;
  description: string;
  iconKey: 'clock' | 'target' | 'book' | 'sparkles' | 'coffee' | 'list';
}

export interface TimezoneOption {
  id: string;
  label: string;
  iana: string;
}

export type TodoPriority = 'low' | 'medium' | 'high';

export type TodoFilter = 'all' | 'active' | 'completed';

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  priority: TodoPriority;
  dueDate: string; // '' or 'YYYY-MM-DD'
  createdAt: string;
  updatedAt: string;
}
