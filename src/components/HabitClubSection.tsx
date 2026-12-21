import { useMemo, useState } from 'react';
import { Check, Plus, Target, Trash2, Users } from 'lucide-react';
import type { ChallengeId, HabitEntry, PersonalHabit } from '../types/club';
import {
  BLUEPRINT_LIMITS,
  computeStreaks,
  formatShortDayLabel,
  getLastNDaysKeys,
} from '../utils/clubLogic';

interface HabitClubSectionProps {
  todayKey: string;
  currentUid: string | null;
  isAdmin: boolean;
  publicLoading: boolean;
  habitEntries: HabitEntry[];
  personalHabits: PersonalHabit[];
  onJoinChallenge: (challengeId: ChallengeId, nickname: string) => void;
  onToggleHabitCheckIn: (entryId: string, dateKey: string) => void;
  onRemoveHabitEntry: (entryId: string) => void;
  onAddPersonalHabit: (title: string, description: string) => void;
  onTogglePersonalHabitDate: (habitId: string, dateKey: string) => void;
  onDeletePersonalHabit: (habitId: string) => void;
}

type TabKey = ChallengeId | 'personal';

const CHALLENGE_META: Record<
  ChallengeId,
  { title: string; lead: string; note: string }
> = {
  'daily-focus': {
    title: 'Daily Focus',
    lead: 'Finish at least one focused study session every day and tap today’s circle to keep your streak alive.',
    note: 'Consistency beats intensity — even 25 quiet minutes counts.',
  },
};

export function HabitClubSection({
  todayKey,
  currentUid,
  isAdmin,
  publicLoading,
  habitEntries,
  personalHabits,
  onJoinChallenge,
  onToggleHabitCheckIn,
  onRemoveHabitEntry,
  onAddPersonalHabit,
  onTogglePersonalHabitDate,
  onDeletePersonalHabit,
}: HabitClubSectionProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('daily-focus');
  const [nickname, setNickname] = useState('');
  const [personalTitle, setPersonalTitle] = useState('');
  const [personalDesc, setPersonalDesc] = useState('');

  const last7Keys = useMemo(() => getLastNDaysKeys(new Date(), 7), []);
  const myOwnerKey = currentUid || 'guest';

  const visibleEntries = useMemo(() => {
    if (activeTab === 'personal') return [];
    return habitEntries
      .filter((e) => e.challengeId === activeTab)
      .sort((a, b) => b.streak - a.streak || b.total - a.total || a.nickname.localeCompare(b.nickname));
  }, [activeTab, habitEntries]);

  const myCurrentEntry = useMemo(() => {
    if (activeTab === 'personal') return null;
    return visibleEntries.find((e) => e.ownerId === myOwnerKey) || null;
  }, [activeTab, myOwnerKey, visibleEntries]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'personal' || !nickname.trim()) return;
    onJoinChallenge(activeTab, nickname);
    setNickname('');
  };

  const handlePersonalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personalTitle.trim()) return;
    onAddPersonalHabit(personalTitle, personalDesc);
    setPersonalTitle('');
    setPersonalDesc('');
  };

  return (
    <section id="challenges" className="study-card p-5 sm:p-7 scroll-mt-20">
      <div className="flex items-start gap-3.5 mb-5">
        <div className="icon-chip w-10 h-10 flex items-center justify-center shrink-0">
          <Users className="w-[18px] h-[18px]" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-display text-[22px] sm:text-[23px] font-medium text-[#f2f3f5] leading-snug tracking-[-0.015em]">
            The habit club
          </h2>
          <p className="text-[13.5px] text-[#949ba8] mt-0.5">
            Join the shared challenges or create a personal habit.
          </p>
        </div>
      </div>

      {/* Interactive Tabs */}
      <div className="flex flex-wrap items-center gap-2.5 mb-5" role="tablist" aria-label="Habit challenges">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'daily-focus'}
          onClick={() => setActiveTab('daily-focus')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-[7px] border text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'daily-focus'
              ? 'border-[#c81e2c] bg-[#c81e2c]/14 text-[#f2f3f5]'
              : 'border-[#2c313b] bg-[#0d0f13] text-[#a1a7b3] hover:text-[#f2f3f5]'
          }`}
        >
          <Target className="w-3.5 h-3.5 text-[#e54856]" aria-hidden="true" />
          <span>Daily Focus</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'personal'}
          onClick={() => setActiveTab('personal')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-[7px] border text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'personal'
              ? 'border-[#c81e2c] bg-[#c81e2c]/14 text-[#f2f3f5]'
              : 'border-[#2c313b] bg-[#0d0f13] text-[#a1a7b3] hover:text-[#f2f3f5]'
          }`}
        >
          <Target className="w-3.5 h-3.5 text-[#e54856]" aria-hidden="true" />
          <span>My personal challenge</span>
        </button>
      </div>

      {/* Tab panels */}
      {activeTab === 'personal' ? (
        <div key="personal" className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-panel-reveal">
          <form onSubmit={handlePersonalSubmit} className="lg:col-span-4 study-inner-card p-5 flex flex-col gap-3.5">
            <div className="icon-chip w-10 h-10 flex items-center justify-center">
              <Plus className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-[20px] font-medium text-[#f2f3f5] mb-1">
                Create a personal habit
              </h3>
              <p className="text-[13px] text-[#949ba8]">
                Track a private routine right beside your study timer — reading, revision, sketching, or hydration.
              </p>
            </div>
            <label className="block">
              <span className="block text-[12px] text-[#c9ced6] mb-1">Habit title</span>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.habitTitleMax}
                value={personalTitle}
                onChange={(e) => setPersonalTitle(e.target.value)}
                placeholder="e.g. Read 20 pages"
                className="w-full rounded-[7px] bg-[#13151a] border border-[#323844] px-3 py-2 text-[13.5px] text-[#f2f3f5] placeholder:text-[#7c8391] focus:outline-none focus:border-[#c81e2c]"
              />
            </label>
            <label className="block">
              <span className="block text-[12px] text-[#c9ced6] mb-1">Short note (optional)</span>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.habitDescMax}
                value={personalDesc}
                onChange={(e) => setPersonalDesc(e.target.value)}
                placeholder="Before sleeping, no phone"
                className="w-full rounded-[7px] bg-[#13151a] border border-[#323844] px-3 py-2 text-[13.5px] text-[#f2f3f5] placeholder:text-[#7c8391] focus:outline-none focus:border-[#c81e2c]"
              />
            </label>
            <button
              type="submit"
              disabled={!personalTitle.trim()}
              className="mt-1 py-2.5 px-4 rounded-[7px] bg-[#f2f3f5] text-[#0b0c0f] font-semibold text-[13.5px] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Add personal habit
            </button>
          </form>

          <div className="lg:col-span-8 study-inner-card p-5 overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[16px] font-semibold text-[#f2f3f5]">Your habits (last 7 days)</h3>
              <span className="text-[12.5px] text-[#949ba8] tabular-nums">
                {personalHabits.length} {personalHabits.length === 1 ? 'habit' : 'habits'}
              </span>
            </div>

            {personalHabits.length === 0 ? (
              <p className="text-[13.5px] text-[#949ba8] py-8 text-center">
                No personal habits yet. Add one on the left to start checking in every day.
              </p>
            ) : (
              <table className="w-full min-w-[540px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#22262e] text-[11.5px] text-[#949ba8]">
                    <th className="py-2 pr-3 font-medium">Habit</th>
                    {last7Keys.map((dk) => {
                      const { weekday, dayNum } = formatShortDayLabel(dk);
                      const isToday = dk === todayKey;
                      return (
                        <th key={dk} className="py-2 px-1 text-center font-medium">
                          <span className={isToday ? 'text-[#e54856]' : ''}>{weekday}</span>
                          <span className={`block tabular-nums ${isToday ? 'text-[#e54856]' : ''}`}>
                            {dayNum}
                          </span>
                        </th>
                      );
                    })}
                    <th className="py-2 px-2 text-right font-medium">Streak</th>
                    <th className="py-2 pl-2 text-right font-medium">Total</th>
                    <th className="py-2 pl-2" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {personalHabits.map((habit) => {
                    const { current } = computeStreaks(habit.checkInDates, new Date());
                    return (
                      <tr key={habit.id} className="border-b border-[#22262e]/60 last:border-b-0">
                        <td className="py-3 pr-3">
                          <p className="text-[13.5px] font-medium text-[#f2f3f5]">{habit.title}</p>
                          {habit.description && (
                            <p className="text-[11.5px] text-[#8b92a0]">{habit.description}</p>
                          )}
                        </td>
                        {last7Keys.map((dk) => {
                          const checked = habit.checkInDates.includes(dk);
                          return (
                            <td key={dk} className="py-3 px-1 text-center">
                              <button
                                type="button"
                                aria-label={`Toggle ${habit.title} for ${dk}`}
                                aria-pressed={checked}
                                onClick={() => onTogglePersonalHabitDate(habit.id, dk)}
                                className={`w-6 h-6 rounded-full inline-flex items-center justify-center border transition-colors cursor-pointer ${
                                  checked
                                    ? 'bg-[#7cb992] border-[#7cb992] text-[#0d1912]'
                                    : 'border-[#363c48] hover:border-[#c81e2c]'
                                }`}
                              >
                                {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                              </button>
                            </td>
                          );
                        })}
                        <td className="py-3 px-2 text-right text-[13px] text-[#c9ced6] tabular-nums">
                          {current}d
                        </td>
                        <td className="py-3 pl-2 text-right text-[13px] text-[#c9ced6] tabular-nums">
                          {habit.checkInDates.length}
                        </td>
                        <td className="py-3 pl-2 text-right">
                          <button
                            type="button"
                            aria-label={`Delete habit ${habit.title}`}
                            onClick={() => onDeletePersonalHabit(habit.id)}
                            className="p-1.5 text-[#7c8391] hover:text-[#e54856] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        <div key="daily-focus" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch animate-panel-reveal">
          {/* Left join/check-in card */}
          <div className="lg:col-span-4 study-inner-card p-5 flex flex-col gap-4">
            <div className="icon-chip w-10 h-10 flex items-center justify-center">
              <Target className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>

            <div>
              <h3 className="font-display text-[21px] font-medium text-[#f2f3f5] mb-2">
                {CHALLENGE_META[activeTab].title}
              </h3>
              <p className="text-[13.5px] text-[#c9ced6] leading-relaxed mb-2">
                {CHALLENGE_META[activeTab].lead}
              </p>
              <p className="text-[12.5px] text-[#949ba8] leading-relaxed">
                {CHALLENGE_META[activeTab].note}
              </p>
            </div>

            {myCurrentEntry ? (
              <div className="mt-auto flex flex-col gap-2.5 pt-2">
                <p className="text-[12.5px] text-[#c9ced6]">
                  Signed up as <strong className="text-[#f2f3f5]">{myCurrentEntry.nickname}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => onToggleHabitCheckIn(myCurrentEntry.id, todayKey)}
                  className={`w-full py-2.5 rounded-[7px] font-semibold text-[13.5px] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 ${
                    myCurrentEntry.checkInDates.includes(todayKey)
                      ? 'bg-[#7cb992]/15 border border-[#7cb992]/55 text-[#8fd0a6]'
                      : 'bg-[#f2f3f5] text-[#0b0c0f] hover:bg-white'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {myCurrentEntry.checkInDates.includes(todayKey)
                      ? 'Checked in today'
                      : 'Check in for today'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveHabitEntry(myCurrentEntry.id)}
                  className="text-[12px] text-[#949ba8] hover:text-[#e54856] underline underline-offset-4 cursor-pointer self-start"
                >
                  Leave challenge
                </button>
              </div>
            ) : (
              <form onSubmit={handleJoinSubmit} className="mt-auto flex flex-col gap-3 pt-2">
                <label className="block">
                  <span className="block text-[12px] text-[#c9ced6] mb-1.5">Display nickname</span>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.nicknameMax}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Your nickname"
                    className="w-full rounded-[7px] bg-[#13151a] border border-[#323844] px-3.5 py-2.5 text-[13.5px] text-[#f2f3f5] placeholder:text-[#7c8391] focus:outline-none focus:border-[#c81e2c]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={!nickname.trim()}
                  className="w-full py-2.5 rounded-[7px] bg-[#f2f3f5] text-[#0b0c0f] font-semibold text-[13.5px] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Join challenge
                </button>
                <p className="text-[11.5px] text-[#8b92a0] leading-relaxed">
                  {currentUid
                    ? 'Your nickname and check-ins appear on the shared community board. Keep nicknames non-identifying.'
                    : 'Joining as a guest saves your entry on this device. Sign in to share it across visitors.'}
                </p>
              </form>
            )}
          </div>

          {/* Right check-in leaderboard */}
          <div className="lg:col-span-8 study-inner-card p-5 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-[16px] font-semibold text-[#f2f3f5]">Community check-ins</h3>
              <span className="text-[12.5px] text-[#949ba8] tabular-nums">
                {visibleEntries.length} {visibleEntries.length === 1 ? 'member' : 'members'}
              </span>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full min-w-[540px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#22262e] text-[11.5px] text-[#949ba8]">
                    <th className="py-2 pr-3 font-medium">Name</th>
                    {last7Keys.map((dk) => {
                      const { weekday, dayNum } = formatShortDayLabel(dk);
                      const isToday = dk === todayKey;
                      return (
                        <th key={dk} className="py-2 px-1 text-center font-medium">
                          <span className={isToday ? 'text-[#e54856]' : ''}>{weekday}</span>
                          <span className={`block tabular-nums ${isToday ? 'text-[#e54856]' : ''}`}>
                            {dayNum}
                          </span>
                        </th>
                      );
                    })}
                    <th className="py-2 px-2 text-right font-medium">Streak</th>
                    <th className="py-2 pl-2 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEntries.map((entry) => {
                    const canEdit = entry.ownerId === myOwnerKey;
                    const canDelete = canEdit || isAdmin;
                    return (
                      <tr key={entry.id} className="border-b border-[#22262e]/60 last:border-b-0">
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="text-[13.5px] text-[#f2f3f5] font-medium">
                              {entry.nickname}
                            </span>
                            {canDelete && !canEdit && (
                              <button
                                type="button"
                                aria-label={`Remove ${entry.nickname}`}
                                onClick={() => onRemoveHabitEntry(entry.id)}
                                className="text-[#7c8391] hover:text-[#e54856] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </td>
                        {last7Keys.map((dk) => {
                          const checked = entry.checkInDates.includes(dk);
                          return (
                            <td key={dk} className="py-3 px-1 text-center">
                              {canEdit ? (
                                <button
                                  type="button"
                                  aria-label={`Check in ${entry.nickname} for ${dk}`}
                                  aria-pressed={checked}
                                  onClick={() => onToggleHabitCheckIn(entry.id, dk)}
                                  className={`w-6 h-6 rounded-full inline-flex items-center justify-center border transition-colors cursor-pointer ${
                                    checked
                                      ? 'bg-[#7cb992] border-[#7cb992] text-[#0d1912]'
                                      : 'border-[#363c48] hover:border-[#c81e2c]'
                                  }`}
                                >
                                  {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                                </button>
                              ) : (
                                <span
                                  aria-label={checked ? 'Checked in' : 'Not checked in'}
                                  className={`w-6 h-6 rounded-full inline-flex items-center justify-center border ${
                                    checked
                                      ? 'bg-[#7cb992] border-[#7cb992] text-[#0d1912]'
                                      : 'border-[#363c48]'
                                  }`}
                                >
                                  {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                                </span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-3 px-2 text-right text-[13px] text-[#c9ced6] tabular-nums">
                          {entry.streak}d
                        </td>
                        <td className="py-3 pl-2 text-right text-[13px] text-[#c9ced6] tabular-nums">
                          {entry.total}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {visibleEntries.length === 0 && (
                <p className="text-[13px] text-[#949ba8] text-center py-8">
                  {publicLoading
                    ? 'Loading the club…'
                    : 'No check-ins yet — be the first to join this challenge!'}
                </p>
              )}
            </div>

            <p className="text-[11.5px] text-[#8b92a0] mt-4">
              Self-reported, in each member’s local time. Last 7 days are displayed; total counts all check-ins.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
