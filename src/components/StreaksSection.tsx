import { Award, Lock, Trophy } from 'lucide-react';
import type { DailyStudyLog } from '../types/club';
import {
  computeLast7DaysStats,
  formatFocusDuration,
  getMilestoneBadges,
} from '../utils/clubLogic';

interface StreaksSectionProps {
  dailyLogs: Record<string, DailyStudyLog>;
  isCloudSynced: boolean;
}

export function StreaksSection({
  dailyLogs,
  isCloudSynced,
}: StreaksSectionProps) {
  const stats = computeLast7DaysStats(dailyLogs, new Date());
  const maxDayMinutes = Math.max(60, ...stats.days.map((d) => d.focusMinutes));
  const badges = getMilestoneBadges({
    lifetimeSessions: stats.lifetimeSessions,
    bestStreak: stats.bestStreak,
    lifetimeMinutes: stats.lifetimeMinutes,
  });

  return (
    <section className="study-card p-5 sm:p-7">
      <div className="flex items-start gap-3.5 mb-6">
        <div className="icon-chip w-10 h-10 flex items-center justify-center shrink-0">
          <Trophy className="w-[18px] h-[18px]" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-display text-[22px] sm:text-[23px] font-medium text-[#f2f3f5] leading-snug tracking-[-0.015em]">
            Study streaks &amp; achievements
          </h2>
          <p className="text-[13.5px] text-[#949ba8] mt-0.5">
            Finish a focus timer session to earn a study day. Small steps add up.
          </p>
        </div>
      </div>

      {/* 3-card stat & 7-day bar chart row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        <div className="lg:col-span-3 study-inner-card p-5 flex flex-col justify-center">
          <span className="text-[12.5px] text-[#949ba8] mb-1">Current study streak</span>
          <strong className="font-display text-[32px] font-medium text-[#f2f3f5] leading-tight tabular-nums">
            {stats.currentStreak} {stats.currentStreak === 1 ? 'day' : 'days'}
          </strong>
          <span className="text-[12px] text-[#949ba8] mt-1 tabular-nums">
            Best: {stats.bestStreak} {stats.bestStreak === 1 ? 'day' : 'days'}
          </span>
        </div>

        <div className="lg:col-span-3 study-inner-card p-5 flex flex-col justify-center">
          <span className="text-[12.5px] text-[#949ba8] mb-1">Focus in the last 7 days</span>
          <strong className="font-display text-[32px] font-medium text-[#e54856] leading-tight tabular-nums">
            {formatFocusDuration(stats.totalMinutes)}
          </strong>
          <span className="text-[12px] text-[#949ba8] mt-1 tabular-nums">
            {stats.totalSessions} completed {stats.totalSessions === 1 ? 'session' : 'sessions'}
          </span>
        </div>

        <div className="lg:col-span-6 study-inner-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[12.5px] text-[#c9ced6]">Last 7 days</span>
            <span className="text-[11.5px] text-[#8b92a0] tabular-nums">
              Daily focus minutes
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-[88px]">
            {stats.days.map((day) => {
              const barHeightPct = day.focusMinutes > 0
                ? Math.max(14, Math.round((day.focusMinutes / maxDayMinutes) * 100))
                : 6;
              return (
                <div
                  key={day.dateKey}
                  title={`${day.weekday} ${day.dayNum}: ${day.focusMinutes}m (${day.sessions} sessions)`}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <div className="w-full max-w-[34px] h-[58px] rounded-t-sm flex items-end justify-center">
                    <div
                      style={{
                        height: `${barHeightPct}%`,
                        backgroundColor: day.focusMinutes > 0 ? '#c81e2c' : '#252932',
                      }}
                      className="w-full rounded-t-[3px] transition-all duration-300"
                    />
                  </div>
                  <div className="text-center leading-tight">
                    <span className="block text-[10.5px] text-[#8b92a0]">{day.weekday}</span>
                    <span className="block text-[10.5px] text-[#c9ced6] tabular-nums">
                      {day.dayNum}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Milestone Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {badges.map((badge) => {
          const pct = Math.min(100, Math.round((badge.currentValue / badge.threshold) * 100));
          return (
            <div
              key={badge.id}
              style={{
                borderColor: badge.unlocked ? 'rgba(200, 30, 44, 0.7)' : undefined,
              }}
              className="study-inner-card study-inner-card-lift p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="w-8 h-8 rounded-[6px] flex items-center justify-center"
                  style={{
                    backgroundColor: badge.unlocked ? 'rgba(200, 30, 44, 0.14)' : '#1a1d24',
                    color: badge.unlocked ? '#e54856' : '#6c7382',
                  }}
                >
                  {badge.unlocked ? (
                    <Award className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </span>
                <span className="text-[11px] font-medium text-[#949ba8] tabular-nums">
                  {Math.min(badge.currentValue, badge.threshold)}/{badge.threshold}
                </span>
              </div>
              <div>
                <p
                  className="text-[14px] font-semibold"
                  style={{ color: badge.unlocked ? '#f2f3f5' : '#949ba8' }}
                >
                  {badge.title}
                </p>
                <p className="text-[12px] text-[#8b92a0] mt-0.5">{badge.requirementLabel}</p>
              </div>
              <div className="w-full h-1 rounded-full bg-[#22262f] overflow-hidden mt-1">
                <div
                  style={{
                    width: `${pct}%`,
                    backgroundColor: '#c81e2c',
                  }}
                  className="h-full rounded-full transition-all duration-300"
                />
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[12px] text-[#8b92a0]">
        {isCloudSynced
          ? 'Study statistics and badges are synced to your account in Firestore.'
          : 'Study statistics and badges are saved on this device.'}
      </p>
    </section>
  );
}
