import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  CloudRain,
  Copy,
  Flame,
  Headphones,
  ListChecks,
  LogIn,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { STUDY_QUOTES, TIMER_PRESETS } from '../data/clubData';
import type { DailyStudyLog, TimerMode } from '../types/club';
import { ambienceEngine } from '../utils/ambienceAudio';
import {
  BLUEPRINT_LIMITS,
  clampInt,
  formatFocusDuration,
  formatTimerClock,
} from '../utils/clubLogic';

interface StudySpaceSectionProps {
  todayLog: DailyStudyLog;
  isCloudSynced: boolean;
  user: User | null;
  isSigningIn: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSessionComplete: (minutesCompleted: number) => void;
  onUpdateTodayLog: (
    patch: Partial<Pick<DailyStudyLog, 'goalText' | 'committedSessions' | 'lastRating' | 'takeaway'>>,
  ) => void;
}

export function StudySpaceSection({
  todayLog,
  isCloudSynced,
  user,
  isSigningIn,
  authError,
  onSignIn,
  onSignOut,
  onSessionComplete,
  onUpdateTodayLog,
}: StudySpaceSectionProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('90-15');
  const [focusMinutes, setFocusMinutes] = useState<number>(90);
  const [breakMinutes, setBreakMinutes] = useState<number>(15);
  const [customOpen, setCustomOpen] = useState<boolean>(false);
  const [customFocusInput, setCustomFocusInput] = useState<string>('45');
  const [customBreakInput, setCustomBreakInput] = useState<string>('10');

  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(90 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);

  // Ambience controls
  const [rainOn, setRainOn] = useState<boolean>(false);
  const [rainVol, setRainVol] = useState<number>(45);
  const [fireOn, setFireOn] = useState<boolean>(false);
  const [fireVol, setFireVol] = useState<number>(40);

  // Copy feedback
  const [copiedGoal, setCopiedGoal] = useState(false);
  const [copiedTakeaway, setCopiedTakeaway] = useState(false);

  const onSessionCompleteRef = useRef(onSessionComplete);
  onSessionCompleteRef.current = onSessionComplete;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const focusMinutesRef = useRef(focusMinutes);
  focusMinutesRef.current = focusMinutes;
  const breakMinutesRef = useRef(breakMinutes);
  breakMinutesRef.current = breakMinutes;

  const totalSeconds = (mode === 'focus' ? focusMinutes : breakMinutes) * 60;
  const progressPct = totalSeconds > 0
    ? Math.min(100, Math.max(0, Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)))
    : 0;

  const ringRadius = 92;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  const quote = useMemo(() => {
    const dayIndex = new Date().getDate() % STUDY_QUOTES.length;
    return STUDY_QUOTES[dayIndex];
  }, []);

  // Countdown tick
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          ambienceEngine.playChime(mutedRef.current);
          if (modeRef.current === 'focus') {
            onSessionCompleteRef.current(focusMinutesRef.current);
            setMode('break');
            return breakMinutesRef.current * 60;
          }
          setMode('focus');
          return focusMinutesRef.current * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  // Ambience audio sync
  useEffect(() => {
    ambienceEngine.setRain(rainOn, rainVol);
  }, [rainOn, rainVol]);

  useEffect(() => {
    ambienceEngine.setFireplace(fireOn, fireVol);
  }, [fireOn, fireVol]);

  const applyPreset = (presetId: string, fMins: number, bMins: number) => {
    setIsRunning(false);
    setSelectedPresetId(presetId);
    setFocusMinutes(fMins);
    setBreakMinutes(bMins);
    setCustomFocusInput(String(fMins));
    setCustomBreakInput(String(bMins));
    setSecondsLeft((mode === 'focus' ? fMins : bMins) * 60);
  };

  const switchMode = (nextMode: TimerMode) => {
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft((nextMode === 'focus' ? focusMinutes : breakMinutes) * 60);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setSecondsLeft((mode === 'focus' ? focusMinutes : breakMinutes) * 60);
  };

  const applyCustomTimer = () => {
    const f = clampInt(Number(customFocusInput), 1, 180);
    const b = clampInt(Number(customBreakInput), 1, 60);
    applyPreset('custom', f, b);
    setCustomOpen(false);
  };

  const logSessionNow = () => {
    const elapsedMinutes = Math.max(1, Math.round((totalSeconds - secondsLeft) / 60) || focusMinutes);
    ambienceEngine.playChime(muted);
    onSessionComplete(mode === 'focus' ? elapsedMinutes : focusMinutes);
    setIsRunning(false);
    setMode('break');
    setSecondsLeft(breakMinutes * 60);
  };

  const copyText = async (text: string, type: 'goal' | 'takeaway') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    if (type === 'goal') {
      setCopiedGoal(true);
      window.setTimeout(() => setCopiedGoal(false), 1800);
    } else {
      setCopiedTakeaway(true);
      window.setTimeout(() => setCopiedTakeaway(false), 1800);
    }
  };

  return (
    <section id="focus" className="scroll-mt-20">
      {/* Section Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 px-0.5">
        <div>
          <p className="text-[11.5px] font-semibold tracking-[0.14em] uppercase text-[#e9be81] mb-1">
            Your Study Space
          </p>
          <h2 className="font-display text-[30px] sm:text-[36px] leading-tight text-[#fff4e6]">
            Let’s Rock n Roll!
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="inline-flex items-center gap-2 text-[13.5px] text-[#c3cbd3]">
            <Snowflake className="w-3.5 h-3.5 text-[#9aa8b8]" aria-hidden="true" />
            <span>Take it one session at a time.</span>
          </p>
          {user?.emailVerified ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#3d4c5b] bg-[#131b26] text-[12.5px] text-[#c3cbd3] hover:text-[#f4ece2] hover:bg-[#1f2b3a] transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{(user.displayName || 'Account').split(' ')[0]} · Sign out</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isSigningIn}
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#3d4c5b] bg-[#131b26] text-[12.5px] text-[#e9be81] hover:border-[#e9be81]/70 hover:bg-[#1f2b3a] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isSigningIn ? 'Signing in…' : 'Sign in to sync'}</span>
            </button>
          )}
        </div>
      </div>
      {authError && (
        <p role="alert" className="text-[12.5px] text-[#f0a292] mb-4 px-0.5">
          {authError}
        </p>
      )}

      {/* 3-Column Bento Grid matching reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Column 1: Flexible Pomodoro Timer */}
        <div className="lg:col-span-4 study-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="flex items-start gap-3">
              <div className="icon-chip w-9 h-9 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-[20px] text-[#f4ece2] leading-snug">
                  Flexible Pomodoro timer
                </h3>
                <p className="text-[12.5px] text-[#9aa8b8] mt-0.5">
                  Choose whatever study and break durations work best for you.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute timer chimes' : 'Mute timer chimes'}
              aria-pressed={muted}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#c3cbd3] hover:text-[#f4ece2] hover:bg-[#212d3e] transition-colors shrink-0 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Preset buttons */}
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {TIMER_PRESETS.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id, preset.focusMinutes, preset.breakMinutes)}
                  className={`px-3 py-1 rounded-full border text-[12.5px] font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#e9be81] bg-[#e9be81]/14 text-[#e9be81]'
                      : 'border-[#3d4c5b] bg-[#131b26] text-[#c3cbd3] hover:text-[#f4ece2] hover:border-[#53667a]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Circular ring */}
          <div className="flex flex-col items-center my-1">
            <div className="relative w-[212px] h-[212px] flex items-center justify-center">
              <svg
                className={`w-full h-full -rotate-90 transition-[filter] duration-500 ${isRunning ? 'animate-ring-breath' : ''}`}
                viewBox="0 0 212 212"
                aria-hidden="true"
              >
                <circle
                  cx="106"
                  cy="106"
                  r={ringRadius}
                  fill="none"
                  stroke="#313d4d"
                  strokeWidth="5"
                />
                <circle
                  cx="106"
                  cy="106"
                  r={ringRadius}
                  fill="none"
                  stroke={mode === 'focus' ? '#e9be81' : '#a7c9b6'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#e9be81] mb-1">
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{mode === 'focus' ? 'Focus time' : 'Break time'}</span>
                </span>
                <span
                  data-testid="timer-clock"
                  className="font-mono text-[44px] font-bold tracking-tight text-[#fff4e6] leading-none tabular-nums"
                >
                  {formatTimerClock(secondsLeft)}
                </span>
                <span className="text-[12px] text-[#9aa8b8] mt-2 tabular-nums">
                  {progressPct}% complete
                </span>
              </div>
            </div>

            {/* Primary controls */}
            <div className="flex items-center justify-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="btn-press inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[9px] bg-[#e9be81] text-[#252323] text-[14px] font-semibold border border-[#edc98c] hover:bg-[#f2cc95] min-w-[162px] cursor-pointer whitespace-nowrap"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>{mode === 'focus' ? 'Start focus' : 'Start break'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={resetTimer}
                aria-label="Reset timer"
                className="w-10 h-10 rounded-[9px] border border-[#3d4c5b] bg-[#131b26] text-[#c3cbd3] hover:text-[#f4ece2] hover:bg-[#212d3e] flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Mode switcher */}
            <div className="inline-flex items-center p-1 rounded-[9px] bg-[#131b26] border border-[#2d3a4b] mt-3.5">
              <button
                type="button"
                onClick={() => switchMode('focus')}
                className={`px-4 py-1.5 rounded-[7px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                  mode === 'focus'
                    ? 'bg-[#2c3a4c] text-[#f4ece2]'
                    : 'text-[#9aa8b8] hover:text-[#f4ece2]'
                }`}
              >
                Focus
              </button>
              <button
                type="button"
                onClick={() => switchMode('break')}
                className={`px-4 py-1.5 rounded-[7px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                  mode === 'break'
                    ? 'bg-[#2c3a4c] text-[#a7c9b6]'
                    : 'text-[#9aa8b8] hover:text-[#f4ece2]'
                }`}
              >
                Break
              </button>
            </div>

            {mode === 'focus' && (
              <button
                type="button"
                onClick={logSessionNow}
                className="mt-2.5 text-[12px] text-[#9aa8b8] hover:text-[#e9be81] underline underline-offset-4 transition-colors cursor-pointer"
              >
                Mark session complete
              </button>
            )}
          </div>

          {/* Collapsible Custom timer */}
          <div className="mt-5 pt-4 border-t border-[#2d3a4b]/70">
            <button
              type="button"
              onClick={() => setCustomOpen((o) => !o)}
              aria-expanded={customOpen}
              className="flex items-center gap-1.5 text-[13px] font-medium text-[#c3cbd3] hover:text-[#f4ece2] cursor-pointer"
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${customOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
              <span>Custom timer</span>
            </button>

            {customOpen && (
              <div className="mt-3 p-3 rounded-[9px] bg-[#131b26] border border-[#2d3a4b] grid grid-cols-2 gap-2.5 animate-panel-reveal">
                <label className="block text-[11.5px] text-[#9aa8b8]">
                  Focus (min)
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={customFocusInput}
                    onChange={(e) => setCustomFocusInput(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-md bg-[#1b2533] border border-[#3d4c5b] text-[#f4ece2] text-sm tabular-nums focus:outline-none focus:border-[#e9be81]"
                  />
                </label>
                <label className="block text-[11.5px] text-[#9aa8b8]">
                  Break (min)
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={customBreakInput}
                    onChange={(e) => setCustomBreakInput(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-md bg-[#1b2533] border border-[#3d4c5b] text-[#f4ece2] text-sm tabular-nums focus:outline-none focus:border-[#e9be81]"
                  />
                </label>
                <button
                  type="button"
                  onClick={applyCustomTimer}
                  className="col-span-2 py-1.5 rounded-md bg-[#2c3a4c] hover:bg-[#36475c] text-[#f4ece2] text-[12.5px] font-medium transition-colors cursor-pointer"
                >
                  Apply custom durations
                </button>
              </div>
            )}
          </div>

          {/* Today stats footer */}
          <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-[#2d3a4b]/70">
            <div>
              <p className="text-[12px] text-[#9aa8b8] mb-0.5">Today’s focus</p>
              <strong
                data-testid="today-focus"
                className="text-[20px] font-bold text-[#e9be81] tabular-nums"
              >
                {formatFocusDuration(todayLog.focusMinutes)}
              </strong>
            </div>
            <div>
              <p className="text-[12px] text-[#9aa8b8] mb-0.5">Sessions finished</p>
              <strong
                data-testid="today-sessions"
                className="text-[20px] font-bold text-[#e9be81] tabular-nums"
              >
                {todayLog.sessionsCompleted}
              </strong>
            </div>
          </div>
        </div>

        {/* Column 2: Room Ambience + Separate Quote card */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <div className="study-card p-5 sm:p-6 flex-1">
            <div className="flex items-start gap-3 mb-6">
              <div className="icon-chip w-9 h-9 flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-[20px] text-[#f4ece2] leading-snug">
                  Room ambience
                </h3>
                <p className="text-[12.5px] text-[#9aa8b8] mt-0.5">
                  Soft procedural natural sounds, gently looped.
                </p>
              </div>
            </div>

            {/* Rain */}
            <div className="mb-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <span className={`w-8 h-8 rounded-lg bg-[#233142] border border-[#354659] flex items-center justify-center text-[#b9cbe6] transition-transform ${rainOn ? 'animate-float-soft border-[#e9be81]/45' : ''}`}>
                    <CloudRain className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] font-medium text-[#f4ece2]">
                    Rain on the window
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={rainOn}
                  aria-label="Rain on the window"
                  onClick={() => setRainOn((v) => !v)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                    rainOn ? 'bg-[#e9be81]' : 'bg-[#364457]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#f4ece2] transition-transform ${
                      rainOn ? 'translate-x-5 bg-[#252323]' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <Volume2 className="w-3.5 h-3.5 text-[#9aa8b8] shrink-0" aria-hidden="true" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={rainVol}
                  aria-label="Rain on the window volume"
                  onChange={(e) => setRainVol(Number(e.target.value))}
                  style={{
                    background: `linear-gradient(to right, #e9be81 ${rainVol}%, #334154 ${rainVol}%)`,
                  }}
                  className="ambience-slider flex-1"
                />
                <span className="text-[12px] text-[#c3cbd3] w-9 text-right tabular-nums">
                  {rainVol}%
                </span>
              </div>
            </div>

            {/* Fireplace */}
            <div className="mb-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <span className={`w-8 h-8 rounded-lg bg-[#2b2726] border border-[#4a3b33] flex items-center justify-center text-[#e9be81] transition-transform ${fireOn ? 'animate-float-soft border-[#e9be81]/60' : ''}`}>
                    <Flame className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] font-medium text-[#f4ece2]">
                    Crackling fireplace
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={fireOn}
                  aria-label="Crackling fireplace"
                  onClick={() => setFireOn((v) => !v)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                    fireOn ? 'bg-[#e9be81]' : 'bg-[#364457]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#f4ece2] transition-transform ${
                      fireOn ? 'translate-x-5 bg-[#252323]' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <Volume2 className="w-3.5 h-3.5 text-[#9aa8b8] shrink-0" aria-hidden="true" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={fireVol}
                  aria-label="Crackling fireplace volume"
                  onChange={(e) => setFireVol(Number(e.target.value))}
                  style={{
                    background: `linear-gradient(to right, #e9be81 ${fireVol}%, #334154 ${fireVol}%)`,
                  }}
                  className="ambience-slider flex-1"
                />
                <span className="text-[12px] text-[#c3cbd3] w-9 text-right tabular-nums">
                  {fireVol}%
                </span>
              </div>
            </div>

            <p className="text-[12.5px] text-[#9aa8b8] leading-relaxed">
              Mix both sounds together, or enjoy a quiet study session. Built with in-browser Web Audio — no external downloads needed.
            </p>
          </div>

          {/* Quote card */}
          <div className="rounded-[13px] border border-[#3a4d47] bg-gradient-to-br from-[#202d2b] to-[#1a242c] p-6">
            <span aria-hidden="true" className="font-display text-[30px] leading-none text-[#e9be81] block mb-1">
              “
            </span>
            <p className="font-display text-[19px] leading-snug text-[#f4ece2] mb-2.5">
              {quote}
            </p>
            <p className="text-[12.5px] text-[#a7c9b6]">You’ve got this ♡</p>
          </div>
        </div>

        {/* Column 3: Today's Intentions + Break-time Reflection */}
        <div className="lg:col-span-4 study-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-start gap-3 mb-5">
            <div className="icon-chip w-9 h-9 flex items-center justify-center shrink-0">
              <ListChecks className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-[20px] text-[#f4ece2] leading-snug">
                Today’s intentions
              </h3>
              <p className="text-[12.5px] text-[#9aa8b8] mt-0.5">
                Optional: plan here, then copy to chat.
              </p>
            </div>
          </div>

          <label className="block mb-4">
            <span className="block text-[12.5px] font-medium text-[#d8e0e8] mb-1.5">
              Your study goal
            </span>
            <textarea
              rows={3}
              maxLength={BLUEPRINT_LIMITS.goalTextMax}
              value={todayLog.goalText}
              onChange={(e) => onUpdateTodayLog({ goalText: e.target.value })}
              placeholder="What do you want to achieve today?"
              className="w-full rounded-[9px] bg-[#131b26] border border-[#354354] px-3.5 py-2.5 text-[13.5px] text-[#f4ece2] placeholder:text-[#7c8c9e] focus:outline-none focus:border-[#e9be81] resize-y"
            />
          </label>

          <label className="block mb-3.5">
            <span className="block text-[12.5px] font-medium text-[#d8e0e8] mb-1.5">
              Sessions I’m committing to
            </span>
            <input
              type="number"
              min={BLUEPRINT_LIMITS.committedMin}
              max={BLUEPRINT_LIMITS.committedMax}
              value={todayLog.committedSessions}
              onChange={(e) =>
                onUpdateTodayLog({ committedSessions: Number(e.target.value) || 1 })
              }
              className="w-full rounded-[9px] bg-[#131b26] border border-[#354354] px-3.5 py-2 text-[13.5px] text-[#f4ece2] tabular-nums focus:outline-none focus:border-[#e9be81]"
            />
          </label>

          <button
            type="button"
            onClick={() =>
              copyText(
                `Goal: ${todayLog.goalText || 'Show up and focus'} (${todayLog.committedSessions} sessions) — Shubh's World`,
                'goal',
              )
            }
            className="w-full py-2.5 rounded-[9px] bg-[#2a3647] border border-[#3d4d61] hover:bg-[#324155] text-[13px] font-semibold text-[#f4ece2] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {copiedGoal ? <Check className="w-3.5 h-3.5 text-[#a7c9b6]" /> : <Copy className="w-3.5 h-3.5 text-[#9aa8b8]" />}
            <span>{copiedGoal ? 'Goal copied' : 'Copy goal to live chat'}</span>
          </button>

          {/* Reflection */}
          <div className="mt-6 pt-5 border-t border-[#2d3a4b]/70 flex-1 flex flex-col">
            <h4 className="font-display text-[17px] text-[#f4ece2] mb-2">
              Break-time reflection
            </h4>
            <p className="text-[12.5px] text-[#9aa8b8] mb-2">Rate your last session</p>
            <div className="flex items-center gap-2 mb-3.5" role="group" aria-label="Session rating">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= todayLog.lastRating;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} out of 5`}
                    aria-pressed={filled}
                    onClick={() => onUpdateTodayLog({ lastRating: star })}
                    className="p-0.5 transition-transform hover:scale-110 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        filled ? 'fill-[#e9be81] text-[#e9be81]' : 'fill-[#485668] text-[#485668]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <textarea
              rows={3}
              maxLength={BLUEPRINT_LIMITS.takeawayMax}
              aria-label="Session takeaway"
              value={todayLog.takeaway}
              onChange={(e) => onUpdateTodayLog({ takeaway: e.target.value })}
              placeholder="One takeaway I don’t want to forget…"
              className="w-full rounded-[9px] bg-[#131b26] border border-[#354354] px-3.5 py-2.5 text-[13.5px] text-[#f4ece2] placeholder:text-[#7c8c9e] focus:outline-none focus:border-[#e9be81] resize-y mb-3.5"
            />

            <button
              type="button"
              onClick={() =>
                copyText(
                  `Session rating: ${todayLog.lastRating || '-'}/5 | Takeaway: ${todayLog.takeaway || 'Still learning!'}`,
                  'takeaway',
                )
              }
              className="w-full py-2.5 rounded-[9px] bg-[#2a3647] border border-[#3d4d61] hover:bg-[#324155] text-[13px] font-semibold text-[#f4ece2] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedTakeaway ? <Check className="w-3.5 h-3.5 text-[#a7c9b6]" /> : <Copy className="w-3.5 h-3.5 text-[#9aa8b8]" />}
              <span>{copiedTakeaway ? 'Takeaway copied' : 'Copy takeaway to live chat'}</span>
            </button>

            <p className="text-[11.5px] text-[#8e9db0] mt-3 leading-relaxed">
              {isCloudSynced
                ? 'Your daily notes and focus logs are synced privately to your Firestore account.'
                : 'Your notes are private on this device. Use “Sign in to sync” to back up across devices.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
