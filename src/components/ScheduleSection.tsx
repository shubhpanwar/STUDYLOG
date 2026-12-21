import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Moon,
  Pencil,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import { TIMEZONE_OPTIONS } from '../data/clubData';
import type { StreamSlotTemplate } from '../types/club';
import {
  addDays,
  BLUEPRINT_LIMITS,
  formatStreamWindowForTimezone,
  formatWeekRangeLabel,
  getStartOfWeekMonday,
  timezoneHHMMToUtc,
  utcTimeToTimezoneHHMM,
} from '../utils/clubLogic';

interface ScheduleSectionProps {
  schedule: StreamSlotTemplate[];
  timezone: string;
  isAdmin: boolean;
  onChangeTimezone: (iana: string) => void;
  onSaveSchedule: (nextSlots: StreamSlotTemplate[]) => void;
  onResetSchedule: () => void;
}

const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ScheduleSection({
  schedule,
  timezone,
  isAdmin,
  onChangeTimezone,
  onSaveSchedule,
  onResetSchedule,
}: ScheduleSectionProps) {
  const thisWeekMonday = useMemo(() => getStartOfWeekMonday(new Date()), []);
  const [weekOffset, setWeekOffset] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<StreamSlotTemplate[]>(schedule);

  const displayedMonday = useMemo(
    () => addDays(thisWeekMonday, weekOffset * 7),
    [thisWeekMonday, weekOffset],
  );

  const resolvedTimezone = useMemo(() => {
    const exists = TIMEZONE_OPTIONS.some((t) => t.iana === timezone);
    return exists ? timezone : 'Asia/Kolkata';
  }, [timezone]);

  const cards = useMemo(() => {
    return schedule.map((slot) => ({
      slot,
      formatted: formatStreamWindowForTimezone(displayedMonday, slot, resolvedTimezone),
    }));
  }, [displayedMonday, resolvedTimezone, schedule]);

  const todayKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate(),
    ).padStart(2, '0')}`;
  }, []);

  const openEditor = () => {
    setDraft(schedule.map((slot) => ({ ...slot })));
    setEditing(true);
  };

  const updateDraftSlot = (dayOffset: number, patch: Partial<StreamSlotTemplate>) => {
    setDraft((prev) =>
      prev.map((slot) => {
        if (slot.dayOffset !== dayOffset) return slot;
        const merged: StreamSlotTemplate = { ...slot, ...patch };
        if (merged.kind === 'live') {
          return {
            dayOffset,
            kind: 'live',
            title: merged.title,
            startUtcHour: merged.startUtcHour ?? 15,
            startUtcMinute: merged.startUtcMinute ?? 0,
            durationHours: merged.durationHours ?? 4,
          };
        }
        return {
          dayOffset,
          kind: merged.kind,
          title: merged.title,
          subtitle: merged.subtitle ?? (merged.kind === 'all-day' ? 'Flexible start' : 'Rest day'),
        };
      }),
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSchedule(draft);
    setEditing(false);
  };

  const handleReset = () => {
    onResetSchedule();
    setEditing(false);
  };

  return (
    <section id="schedule" className="study-card p-5 sm:p-7 scroll-mt-20">
      {/* Header row with Edit button + timezone selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-start gap-3.5">
          <div className="icon-chip w-10 h-10 flex items-center justify-center shrink-0">
            <Calendar className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-[22px] sm:text-[23px] font-medium text-[#f2f3f5] leading-snug tracking-[-0.015em]">
              Weekly Shubh’s Schedule
            </h2>
            <p className="text-[13.5px] text-[#949ba8] mt-0.5">
              Weekly plans · automatically converted to your time zone.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => (editing ? setEditing(false) : openEditor())}
            className={`btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[7px] border text-[13px] font-medium cursor-pointer whitespace-nowrap ${
              editing
                ? 'border-[#c81e2c] bg-[#c81e2c]/14 text-[#f2f3f5]'
                : 'border-[#323844] bg-[#0d0f13] text-[#f2f3f5] hover:border-[#c81e2c]/60 hover:bg-[#1a1d24]'
            }`}
          >
            {editing ? (
              <>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Close editor</span>
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5 text-[#e54856]" aria-hidden="true" />
                <span>Edit</span>
              </>
            )}
          </button>

          <label className="inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#e54856] shrink-0" aria-hidden="true" />
            <span className="sr-only">Your time zone</span>
            <select
              aria-label="Your time zone"
              value={resolvedTimezone}
              onChange={(e) => onChangeTimezone(e.target.value)}
              className="rounded-[7px] bg-[#0d0f13] border border-[#323844] px-3.5 py-2 text-[13px] text-[#f2f3f5] focus:outline-none focus:border-[#c81e2c] cursor-pointer min-w-[175px] transition-colors"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz.id} value={tz.iana}>
                  {tz.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Inline Editor Panel */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="mb-5 p-4 sm:p-5 rounded-[8px] bg-[#0d0f13] border border-[#c81e2c]/40 animate-panel-reveal"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            {draft.map((slot) => {
              const localHHMM = utcTimeToTimezoneHHMM(
                slot.startUtcHour ?? 15,
                slot.startUtcMinute ?? 0,
                resolvedTimezone,
              );
              return (
                <div
                  key={slot.dayOffset}
                  className="p-3.5 rounded-[7px] bg-[#13151a] border border-[#262a33] flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold text-[#e54856]">
                      {WEEKDAY_NAMES[slot.dayOffset]}
                    </span>
                    <select
                      aria-label={`${WEEKDAY_NAMES[slot.dayOffset]} session type`}
                      value={slot.kind}
                      onChange={(e) =>
                        updateDraftSlot(slot.dayOffset, {
                          kind: e.target.value as StreamSlotTemplate['kind'],
                        })
                      }
                      className="rounded-[5px] bg-[#0d0f13] border border-[#323844] px-2 py-1 text-[11.5px] text-[#c9ced6] focus:outline-none focus:border-[#c81e2c] cursor-pointer"
                    >
                      <option value="live">Timed session</option>
                      <option value="all-day">All-day</option>
                      <option value="off">Rest / off</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.scheduleTitleMax}
                    aria-label={`${WEEKDAY_NAMES[slot.dayOffset]} plan title`}
                    value={slot.title}
                    onChange={(e) => updateDraftSlot(slot.dayOffset, { title: e.target.value })}
                    placeholder="Plan title"
                    className="w-full rounded-[6px] bg-[#0d0f13] border border-[#323844] px-2.5 py-1.5 text-[13px] text-[#f2f3f5] placeholder:text-[#7c8391] focus:outline-none focus:border-[#c81e2c]"
                  />

                  {slot.kind === 'live' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-[11px] text-[#949ba8]">
                        Start
                        <input
                          type="time"
                          aria-label={`${WEEKDAY_NAMES[slot.dayOffset]} start time`}
                          value={localHHMM}
                          onChange={(e) => {
                            const utc = timezoneHHMMToUtc(e.target.value, resolvedTimezone);
                            updateDraftSlot(slot.dayOffset, {
                              startUtcHour: utc.hour,
                              startUtcMinute: utc.minute,
                            });
                          }}
                          className="mt-1 w-full rounded-[6px] bg-[#0d0f13] border border-[#323844] px-2 py-1 text-[12px] text-[#f2f3f5] tabular-nums focus:outline-none focus:border-[#c81e2c]"
                        />
                      </label>
                      <label className="block text-[11px] text-[#949ba8]">
                        Hours
                        <input
                          type="number"
                          min={0.5}
                          max={16}
                          step={0.5}
                          aria-label={`${WEEKDAY_NAMES[slot.dayOffset]} duration hours`}
                          value={slot.durationHours ?? 4}
                          onChange={(e) =>
                            updateDraftSlot(slot.dayOffset, {
                              durationHours: Number(e.target.value) || 1,
                            })
                          }
                          className="mt-1 w-full rounded-[6px] bg-[#0d0f13] border border-[#323844] px-2 py-1 text-[12px] text-[#f2f3f5] tabular-nums focus:outline-none focus:border-[#c81e2c]"
                        />
                      </label>
                    </div>
                  ) : (
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.scheduleSubtitleMax}
                      aria-label={`${WEEKDAY_NAMES[slot.dayOffset]} note`}
                      value={slot.subtitle ?? ''}
                      onChange={(e) => updateDraftSlot(slot.dayOffset, { subtitle: e.target.value })}
                      placeholder={slot.kind === 'all-day' ? 'Flexible start' : 'Short note'}
                      className="w-full rounded-[6px] bg-[#0d0f13] border border-[#323844] px-2.5 py-1.5 text-[12.5px] text-[#c9ced6] placeholder:text-[#7c8391] focus:outline-none focus:border-[#c81e2c]"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#22262e]">
            <p className="text-[12px] text-[#949ba8]">
              {isAdmin
                ? 'Saving publishes this schedule live in Firestore for everyone.'
                : 'Changes save on this device. Sign in as Shubh to publish for everyone.'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="btn-press inline-flex items-center gap-1.5 px-3 py-2 rounded-[7px] border border-[#323844] text-[12.5px] text-[#c9ced6] hover:text-[#f2f3f5] hover:bg-[#1a1d24] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset defaults</span>
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="btn-press px-3.5 py-2 rounded-[7px] border border-[#323844] text-[12.5px] text-[#c9ced6] hover:text-[#f2f3f5] hover:bg-[#1a1d24] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-[7px] bg-[#f2f3f5] text-[#0b0c0f] text-[13px] font-semibold hover:bg-white cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>Save schedule</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Week navigation bar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <button
          type="button"
          onClick={() => setWeekOffset((o) => o - 1)}
          aria-label="Previous week"
          className="btn-press w-8 h-8 rounded-[6px] flex items-center justify-center text-[#c9ced6] hover:text-[#f2f3f5] hover:bg-[#1a1d24] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        <strong className="text-[14.5px] font-semibold text-[#f2f3f5] tabular-nums">
          {formatWeekRangeLabel(displayedMonday)}
        </strong>

        <button
          type="button"
          onClick={() => setWeekOffset((o) => o + 1)}
          aria-label="Next week"
          className="btn-press w-8 h-8 rounded-[6px] flex items-center justify-center text-[#c9ced6] hover:text-[#f2f3f5] hover:bg-[#1a1d24] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setWeekOffset(0)}
          className="btn-press text-[13px] font-medium text-[#e54856] hover:text-[#f06e7a] ml-1 cursor-pointer"
        >
          This week
        </button>
      </div>

      {/* 7-day grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-4">
        {cards.map(({ slot, formatted }) => {
          const isToday = formatted.dateKey === todayKey;
          const borderColor = isToday
            ? 'rgba(200, 30, 44, 0.8)'
            : slot.kind === 'all-day'
              ? 'rgba(124, 185, 146, 0.32)'
              : undefined;

          return (
            <article
              key={formatted.dateKey}
              style={{ borderColor }}
              className="study-inner-card study-inner-card-lift p-3.5 flex flex-col min-h-[146px]"
            >
              <div className="flex items-center justify-between text-[12.5px] mb-3">
                <span className={isToday ? 'text-[#e54856] font-semibold' : 'text-[#c9ced6]'}>
                  {formatted.weekday}
                </span>
                <span className="text-[#949ba8] tabular-nums">{formatted.dayNum}</span>
              </div>

              <div className="mb-2">
                {slot.kind === 'live' && (
                  <Moon className="w-4 h-4 text-[#b4bbc7]" aria-hidden="true" />
                )}
                {slot.kind === 'all-day' && (
                  <Sun className="w-4 h-4 text-[#7cb992]" aria-hidden="true" />
                )}
                {slot.kind === 'off' && (
                  <Coffee className="w-4 h-4 text-[#949ba8]" aria-hidden="true" />
                )}
              </div>

              <strong className="text-[13.5px] font-semibold text-[#f2f3f5] leading-snug mb-1.5">
                {slot.title}
              </strong>

              <p className="text-[12px] text-[#949ba8] leading-snug tabular-nums">
                {formatted.timeRange}
              </p>

              {formatted.subLabel && (
                <p className="text-[11px] text-[#7c8391] mt-auto pt-3 tabular-nums">
                  {formatted.subLabel}
                </p>
              )}
            </article>
          );
        })}
      </div>

      <p className="text-[12.5px] text-[#949ba8]">
        All session times automatically adjust to your selected time zone.
      </p>
    </section>
  );
}
