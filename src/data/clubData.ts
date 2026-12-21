import type {
  StreamSlotTemplate,
  StudyTip,
  TimerPreset,
  TimezoneOption,
} from '../types/club';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_porsche_studio_1797835884420.jpg';

export const CLUB_LINKS = {
  youtube: 'https://www.youtube.com/',
};

export const TIMER_PRESETS: TimerPreset[] = [
  { id: '25-5', label: '25/5', focusMinutes: 25, breakMinutes: 5 },
  { id: '50-10', label: '50/10', focusMinutes: 50, breakMinutes: 10 },
  { id: '60-10', label: '60/10', focusMinutes: 60, breakMinutes: 10 },
  { id: '90-15', label: '90/15', focusMinutes: 90, breakMinutes: 15 },
];

export const STUDY_QUOTES = [
  'Precision is built one measured session at a time.',
  'Quiet discipline builds lasting momentum. Stay consistent.',
  'Form follows focus — strip away the noise and begin.',
  'Show up for your future self — one block, one goal, one finish.',
];

export const DEFAULT_WEEKLY_SCHEDULE: StreamSlotTemplate[] = [
  {
    dayOffset: 0,
    kind: 'live',
    title: 'Evening study',
    startUtcHour: 15,
    startUtcMinute: 0,
    durationHours: 4,
  },
  {
    dayOffset: 1,
    kind: 'off',
    title: 'Rest & review',
    subtitle: 'Will be back soon',
  },
  {
    dayOffset: 2,
    kind: 'all-day',
    title: 'All-day study',
    subtitle: 'Flexible start',
  },
  {
    dayOffset: 3,
    kind: 'all-day',
    title: 'All-day study',
    subtitle: 'Flexible start',
  },
  {
    dayOffset: 4,
    kind: 'live',
    title: 'Evening deep focus',
    startUtcHour: 15,
    startUtcMinute: 30,
    durationHours: 4,
  },
  {
    dayOffset: 5,
    kind: 'live',
    title: 'Weekend marathon',
    startUtcHour: 9,
    startUtcMinute: 0,
    durationHours: 6,
  },
  {
    dayOffset: 6,
    kind: 'off',
    title: 'Quiet Sunday',
    subtitle: 'Recharge for Monday',
  },
];

export const TIMEZONE_OPTIONS: TimezoneOption[] = [
  { id: 'Asia/Kolkata', label: 'India · Kolkata', iana: 'Asia/Kolkata' },
  { id: 'UTC', label: 'UTC', iana: 'UTC' },
  { id: 'America/Chicago', label: 'USA · Central', iana: 'America/Chicago' },
  { id: 'America/New_York', label: 'USA · Eastern', iana: 'America/New_York' },
  { id: 'America/Denver', label: 'USA · Mountain', iana: 'America/Denver' },
  { id: 'America/Los_Angeles', label: 'USA · Pacific', iana: 'America/Los_Angeles' },
  { id: 'America/Toronto', label: 'Canada · Toronto', iana: 'America/Toronto' },
  { id: 'Europe/London', label: 'UK · London', iana: 'Europe/London' },
  { id: 'Europe/Paris', label: 'Europe · Paris', iana: 'Europe/Paris' },
  { id: 'Europe/Istanbul', label: 'Türkiye · Istanbul', iana: 'Europe/Istanbul' },
  { id: 'Asia/Tehran', label: 'Iran · Tehran', iana: 'Asia/Tehran' },
  { id: 'Asia/Dubai', label: 'UAE · Dubai', iana: 'Asia/Dubai' },
  { id: 'Asia/Karachi', label: 'Pakistan · Karachi', iana: 'Asia/Karachi' },
  { id: 'Asia/Dhaka', label: 'Bangladesh · Dhaka', iana: 'Asia/Dhaka' },
  { id: 'Asia/Singapore', label: 'Singapore', iana: 'Asia/Singapore' },
  { id: 'Asia/Tokyo', label: 'Japan · Tokyo', iana: 'Asia/Tokyo' },
  { id: 'Australia/Sydney', label: 'Australia · Sydney', iana: 'Australia/Sydney' },
  { id: 'America/Sao_Paulo', label: 'Brazil · São Paulo', iana: 'America/Sao_Paulo' },
];

export const STUDY_TIPS: StudyTip[] = [
  {
    id: 'blocks',
    title: 'Fixed study blocks',
    description: 'Choose a manageable focus block with a real break. Give yourself a clear start and stop.',
    iconKey: 'clock',
  },
  {
    id: 'distractions',
    title: 'Keep distractions out',
    description: 'Put your phone away and write down distracting thoughts instead of following them.',
    iconKey: 'target',
  },
  {
    id: 'recall',
    title: 'Active recall',
    description: 'Close your notes and retrieve the key concepts from memory. Then check and correct.',
    iconKey: 'book',
  },
  {
    id: 'spaced',
    title: 'Spaced review',
    description: 'Revisit topics over several days. Prioritize the material you find hardest to recall.',
    iconKey: 'sparkles',
  },
  {
    id: 'breaks',
    title: 'Make breaks count',
    description: 'Stretch, walk, hydrate, and rest your eyes. Come back ready for the next session.',
    iconKey: 'coffee',
  },
  {
    id: 'goal',
    title: 'One clear goal',
    description: 'Define one realistic task for each focus session. End with a takeaway in your own words.',
    iconKey: 'list',
  },
];
