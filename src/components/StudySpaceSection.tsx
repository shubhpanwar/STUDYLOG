import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  CloudRain,
  Flame,
  Gauge,
  Headphones,
  ListChecks,
  LogIn,
  LogOut,
  Music,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  Waves,
  Wind,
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
    patch: Partial<
      Pick<
        DailyStudyLog,
        | 'goalText'
        | 'committedSessions'
        | 'lastRating'
        | 'takeaway'
        | 'goalCompleted'
        | 'reflectionCompleted'
      >
    >,
  ) => void;
}

const DIAL_TICKS = Array.from({ length: 24 }, (_, idx) => {
  const angle = (idx * 360) / 24;
  const isMajor = idx % 6 === 0;
  return { idx, angle, isMajor };
});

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
  const [padOn, setPadOn] = useState<boolean>(false);
  const [padVol, setPadVol] = useState<number>(45);
  const [breezeOn, setBreezeOn] = useState<boolean>(false);
  const [breezeVol, setBreezeVol] = useState<number>(35);
  const [humOn, setHumOn] = useState<boolean>(false);
  const [humVol, setHumVol] = useState<number>(30);
  const [brownOn, setBrownOn] = useState<boolean>(false);
  const [brownVol, setBrownVol] = useState<number>(40);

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

  useEffect(() => {
    ambienceEngine.setPianoPad(padOn, padVol);
  }, [padOn, padVol]);

  useEffect(() => {
    ambienceEngine.setBreeze(breezeOn, breezeVol);
  }, [breezeOn, breezeVol]);

  useEffect(() => {
    ambienceEngine.setFocusHum(humOn, humVol);
  }, [humOn, humVol]);

  useEffect(() => {
    ambienceEngine.setBrownNoise(brownOn, brownVol);
  }, [brownOn, brownVol]);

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

  const toggleChannel = (
    setter: React.Dispatch<React.SetStateAction<boolean>>,
    current: boolean,
    apply: (nextOn: boolean, vol: number) => void,
    vol: number,
  ) => {
    const next = !current;
    ambienceEngine.unlock();
    apply(next, vol);
    setter(next);
  };

  const changeChannelVolume = (
    setter: React.Dispatch<React.SetStateAction<number>>,
    rawVol: number,
    isOn: boolean,
    apply: (nextOn: boolean, vol: number) => void,
  ) => {
    const nextVol = Math.max(0, Math.min(100, rawVol));
    if (isOn) {
      ambienceEngine.unlock();
      apply(true, nextVol);
    }
    setter(nextVol);
  };

  const ambienceChannels = [
    {
      id: 'rain',
      label: 'Rain on the window',
      icon: CloudRain,
      on: rainOn,
      vol: rainVol,
      toggle: () =>
        toggleChannel(setRainOn, rainOn, (n, v) => ambienceEngine.setRain(n, v), rainVol),
      setVol: (v: number) =>
        changeChannelVolume(setRainVol, v, rainOn, (n, val) => ambienceEngine.setRain(n, val)),
    },
    {
      id: 'fire',
      label: 'Crackling fireplace',
      icon: Flame,
      on: fireOn,
      vol: fireVol,
      toggle: () =>
        toggleChannel(setFireOn, fireOn, (n, v) => ambienceEngine.setFireplace(n, v), fireVol),
      setVol: (v: number) =>
        changeChannelVolume(setFireVol, v, fireOn, (n, val) => ambienceEngine.setFireplace(n, val)),
    },
    {
      id: 'pad',
      label: 'Warm lo-fi pad',
      icon: Music,
      on: padOn,
      vol: padVol,
      toggle: () =>
        toggleChannel(setPadOn, padOn, (n, v) => ambienceEngine.setPianoPad(n, v), padVol),
      setVol: (v: number) =>
        changeChannelVolume(setPadVol, v, padOn, (n, val) => ambienceEngine.setPianoPad(n, val)),
    },
    {
      id: 'breeze',
      label: 'Wind & soft chimes',
      icon: Wind,
      on: breezeOn,
      vol: breezeVol,
      toggle: () =>
        toggleChannel(setBreezeOn, breezeOn, (n, v) => ambienceEngine.setBreeze(n, v), breezeVol),
      setVol: (v: number) =>
        changeChannelVolume(setBreezeVol, v, breezeOn, (n, val) => ambienceEngine.setBreeze(n, val)),
    },
    {
      id: 'hum',
      label: 'Alpha focus hum',
      icon: Waves,
      on: humOn,
      vol: humVol,
      toggle: () =>
        toggleChannel(setHumOn, humOn, (n, v) => ambienceEngine.setFocusHum(n, v), humVol),
      setVol: (v: number) =>
        changeChannelVolume(setHumVol, v, humOn, (n, val) => ambienceEngine.setFocusHum(n, val)),
    },
    {
      id: 'brown',
      label: 'Soft brown noise',
      icon: AudioLines,
      on: brownOn,
      vol: brownVol,
      toggle: () =>
        toggleChannel(setBrownOn, brownOn, (n, v) => ambienceEngine.setBrownNoise(n, v), brownVol),
      setVol: (v: number) =>
        changeChannelVolume(setBrownVol, v, brownOn, (n, val) => ambienceEngine.setBrownNoise(n, val)),
    },
  ];

  return (
    <section id="focus" className="scroll-mt-20">
      {/* Section Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 px-0.5">
        <div>
          <p className="text-[12px] font-medium text-[#e54856] mb-1">
            Your Study Space
          </p>
          <h2 className="font-display text-[30px] sm:text-[36px] font-medium tracking-[-0.025em] leading-tight text-[#f2f3f5]">
            Let’s Rock n Roll!
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="inline-flex items-center gap-2 text-[13.5px] text-[#a1a7b3]">
            <Gauge className="w-3.5 h-3.5 text-[#949ba8]" aria-hidden="true" />
            <span>Take it one session at a time.</span>
          </p>
          {user?.emailVerified ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-[#363c48] bg-[#13151a] text-[12.5px] text-[#c9ced6] hover:text-[#f2f3f5] hover:bg-[#1a1d24] transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{(user.displayName || 'Account').split(' ')[0]} · Sign out</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isSigningIn}
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-[#363c48] bg-[#13151a] text-[12.5px] font-medium text-[#f2f3f5] hover:border-[#c81e2c]/70 hover:bg-[#1a1d24] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 text-[#e54856]" aria-hidden="true" />
              <span>{isSigningIn ? 'Signing in…' : 'Sign in to sync'}</span>
            </button>
          )}
        </div>
      </div>
      {authError && (
        <p role="alert" className="text-[12.5px] text-[#f08b94] mb-4 px-0.5">
          {authError}
        </p>
      )}

      {/* 3-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Column 1: Sport Chrono Pomodoro Timer */}
        <div className="lg:col-span-4 study-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="flex items-start gap-3">
              <div className="icon-chip w-9 h-9 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-[19.5px] font-medium text-[#f2f3f5] leading-snug tracking-[-0.01em]">
                  Flexible Pomodoro timer
                </h3>
                <p className="text-[12.5px] text-[#949ba8] mt-0.5">
                  Choose whatever study and break durations work best for you.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute timer chimes' : 'Mute timer chimes'}
              aria-pressed={muted}
              className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[#c9ced6] hover:text-[#f2f3f5] hover:bg-[#1e222a] transition-colors shrink-0 cursor-pointer"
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
                  className={`px-3 py-1 rounded-[6px] border text-[12.5px] font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#c81e2c] bg-[#c81e2c]/15 text-[#f2f3f5]'
                      : 'border-[#2c313b] bg-[#0d0f13] text-[#a1a7b3] hover:text-[#f2f3f5] hover:border-[#495160]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Sport Chrono circular dial */}
          <div className="flex flex-col items-center my-1">
            <div className="relative w-[216px] h-[216px] flex items-center justify-center">
              <svg
                className={`w-full h-full transition-[filter] duration-500 ${isRunning ? 'animate-ring-breath' : ''}`}
                viewBox="0 0 216 216"
                aria-hidden="true"
              >
                {/* Dial tick marks */}
                {DIAL_TICKS.map(({ idx, angle, isMajor }) => (
                  <line
                    key={idx}
                    x1="108"
                    y1={isMajor ? '24' : '27'}
                    x2="108"
                    y2="32"
                    stroke={isMajor ? '#6d7584' : '#303642'}
                    strokeWidth={isMajor ? '1.75' : '1.1'}
                    strokeLinecap="round"
                    transform={`rotate(${angle} 108 108)`}
                  />
                ))}

                {/* Outer track ring */}
                <circle
                  cx="108"
                  cy="108"
                  r={ringRadius}
                  fill="none"
                  stroke="#262b35"
                  strokeWidth="4.5"
                />
                {/* Progress sweep arc */}
                <circle
                  cx="108"
                  cy="108"
                  r={ringRadius}
                  fill="none"
                  stroke={mode === 'focus' ? '#c81e2c' : '#7cb992'}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 108 108)"
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  className={`inline-flex items-center gap-1.5 text-[12px] font-medium mb-1 ${
                    mode === 'focus' ? 'text-[#e54856]' : 'text-[#8fd0a6]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{mode === 'focus' ? 'Focus time' : 'Break time'}</span>
                </span>
                <span
                  data-testid="timer-clock"
                  className="font-mono text-[42px] font-semibold tracking-tight text-[#f2f3f5] leading-none tabular-nums"
                >
                  {formatTimerClock(secondsLeft)}
                </span>
                <span className="text-[11.5px] text-[#949ba8] mt-2 tabular-nums">
                  {progressPct}% complete
                </span>
              </div>
            </div>

            {/* Primary controls */}
            <div className="flex items-center justify-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="btn-press inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[7px] bg-[#f2f3f5] text-[#0b0c0f] text-[13.5px] font-semibold border border-white/80 hover:bg-white min-w-[162px] cursor-pointer whitespace-nowrap"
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
                className="w-10 h-10 rounded-[7px] border border-[#363c48] bg-[#0d0f13] text-[#c9ced6] hover:text-[#f2f3f5] hover:border-[#4c5463] flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Mode switcher */}
            <div className="inline-flex items-center p-1 rounded-[7px] bg-[#0d0f13] border border-[#262a33] mt-3.5">
              <button
                type="button"
                onClick={() => switchMode('focus')}
                className={`px-4 py-1.5 rounded-[5px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                  mode === 'focus'
                    ? 'bg-[#21252e] text-[#f2f3f5]'
                    : 'text-[#949ba8] hover:text-[#f2f3f5]'
                }`}
              >
                Focus
              </button>
              <button
                type="button"
                onClick={() => switchMode('break')}
                className={`px-4 py-1.5 rounded-[5px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                  mode === 'break'
                    ? 'bg-[#21252e] text-[#8fd0a6]'
                    : 'text-[#949ba8] hover:text-[#f2f3f5]'
                }`}
              >
                Break
              </button>
            </div>

            {mode === 'focus' && (
              <button
                type="button"
                onClick={logSessionNow}
                className="mt-2.5 text-[12px] text-[#949ba8] hover:text-[#e54856] underline underline-offset-4 transition-colors cursor-pointer"
              >
                Mark session complete
              </button>
            )}
          </div>

          {/* Collapsible Custom timer */}
          <div className="mt-5 pt-4 border-t border-[#22262e]">
            <button
              type="button"
              onClick={() => setCustomOpen((o) => !o)}
              aria-expanded={customOpen}
              className="flex items-center gap-1.5 text-[13px] font-medium text-[#c9ced6] hover:text-[#f2f3f5] cursor-pointer"
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${customOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
              <span>Custom timer</span>
            </button>

            {customOpen && (
              <div className="mt-3 p-3 rounded-[8px] bg-[#0d0f13] border border-[#262a33] grid grid-cols-2 gap-2.5 animate-panel-reveal">
                <label className="block text-[11.5px] text-[#949ba8]">
                  Focus (min)
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={customFocusInput}
                    onChange={(e) => setCustomFocusInput(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-[6px] bg-[#13151a] border border-[#363c48] text-[#f2f3f5] text-sm tabular-nums focus:outline-none focus:border-[#c81e2c]"
                  />
                </label>
                <label className="block text-[11.5px] text-[#949ba8]">
                  Break (min)
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={customBreakInput}
                    onChange={(e) => setCustomBreakInput(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-[6px] bg-[#13151a] border border-[#363c48] text-[#f2f3f5] text-sm tabular-nums focus:outline-none focus:border-[#c81e2c]"
                  />
                </label>
                <button
                  type="button"
                  onClick={applyCustomTimer}
                  className="col-span-2 py-1.5 rounded-[6px] bg-[#21252e] hover:bg-[#2b303b] text-[#f2f3f5] text-[12.5px] font-medium transition-colors cursor-pointer"
                >
                  Apply custom durations
                </button>
              </div>
            )}
          </div>

          {/* Today stats footer */}
          <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-[#22262e]">
            <div>
              <p className="text-[12px] text-[#949ba8] mb-0.5">Today’s focus</p>
              <strong
                data-testid="today-focus"
                className="font-display text-[22px] font-semibold text-[#f2f3f5] tabular-nums"
              >
                {formatFocusDuration(todayLog.focusMinutes)}
              </strong>
            </div>
            <div>
              <p className="text-[12px] text-[#949ba8] mb-0.5">Sessions finished</p>
              <strong
                data-testid="today-sessions"
                className="font-display text-[22px] font-semibold text-[#e54856] tabular-nums"
              >
                {todayLog.sessionsCompleted}
              </strong>
            </div>
          </div>
        </div>

        {/* Column 2: Room Ambience + Separate Quote card */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <div className="study-card p-5 sm:p-6 flex-1">
            <div className="flex items-start gap-3 mb-4">
              <div className="icon-chip w-9 h-9 flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-[19.5px] font-medium text-[#f2f3f5] leading-snug tracking-[-0.01em]">
                  Room ambience
                </h3>
                <p className="text-[12.5px] text-[#949ba8] mt-0.5">
                  Soft procedural study tones &amp; natural sounds.
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {ambienceChannels.map(({ id, label, icon: Icon, on, vol, toggle, setVol }) => (
                <div key={id}>
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-[6px] border flex items-center justify-center shrink-0 transition-colors ${
                          on
                            ? 'animate-float-soft bg-[#c81e2c]/12 border-[#c81e2c]/55 text-[#e54856]'
                            : 'bg-[#0d0f13] border-[#2c313b] text-[#a1a7b3]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <span className="text-[13.5px] font-medium text-[#f2f3f5] truncate">
                        {label}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={label}
                      onClick={toggle}
                      className={`w-10 h-5.5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                        on ? 'bg-[#c81e2c]' : 'bg-[#2a2f3a]'
                      }`}
                    >
                      <span
                        className={`block w-4.5 h-4.5 rounded-full transition-transform ${
                          on ? 'translate-x-4.5 bg-[#f2f3f5]' : 'translate-x-0 bg-[#c9ced6]'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center gap-2.5 pl-0.5">
                    <Volume2 className="w-3.5 h-3.5 text-[#7c8391] shrink-0" aria-hidden="true" />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={vol}
                      aria-label={`${label} volume`}
                      onChange={(e) => setVol(Number(e.target.value))}
                      style={{
                        background: `linear-gradient(to right, #c81e2c ${vol}%, #2b303a ${vol}%)`,
                      }}
                      className="ambience-slider flex-1"
                    />
                    <span className="text-[11.5px] text-[#a1a7b3] w-8 text-right tabular-nums">
                      {vol}%
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[12px] text-[#949ba8] leading-relaxed mt-4 pt-3.5 border-t border-[#22262e]">
              Mix tones together or keep it quiet. Pure Web Audio — no external downloads needed.
            </p>
          </div>

          {/* Quote card */}
          <div className="rounded-[10px] border border-[#2c313b] border-t-white/10 bg-gradient-to-br from-[#16181e] to-[#0d0f13] p-6">
            <span aria-hidden="true" className="font-display text-[28px] leading-none text-[#c81e2c] block mb-1.5">
              “
            </span>
            <p className="font-display text-[19px] font-normal leading-snug tracking-[-0.01em] text-[#f2f3f5] mb-3">
              {quote}
            </p>
            <p className="text-[12.5px] text-[#949ba8]">Stay composed. Stay driven.</p>
          </div>
        </div>

        {/* Column 3: Today's Intentions + Break-time Reflection */}
        <div className="lg:col-span-4 study-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-start gap-3 mb-5">
            <div className="icon-chip w-9 h-9 flex items-center justify-center shrink-0">
              <ListChecks className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-[19.5px] font-medium text-[#f2f3f5] leading-snug tracking-[-0.01em]">
                Today’s intentions
              </h3>
              <p className="text-[12.5px] text-[#949ba8] mt-0.5">
                Set your daily goal and mark it completed.
              </p>
            </div>
          </div>

          <label className="block mb-4">
            <span className="block text-[12.5px] font-medium text-[#c9ced6] mb-1.5">
              Your study goal
            </span>
            <textarea
              rows={3}
              maxLength={BLUEPRINT_LIMITS.goalTextMax}
              value={todayLog.goalText}
              onChange={(e) => onUpdateTodayLog({ goalText: e.target.value })}
              placeholder="What do you want to achieve today?"
              className="w-full rounded-[7px] bg-[#0d0f13] border border-[#2c313b] px-3.5 py-2.5 text-[13.5px] text-[#f2f3f5] placeholder:text-[#7c8391] focus:outline-none focus:border-[#c81e2c] resize-y"
            />
          </label>

          <label className="block mb-3.5">
            <span className="block text-[12.5px] font-medium text-[#c9ced6] mb-1.5">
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
              className="w-full rounded-[7px] bg-[#0d0f13] border border-[#2c313b] px-3.5 py-2 text-[13.5px] text-[#f2f3f5] tabular-nums focus:outline-none focus:border-[#c81e2c]"
            />
          </label>

          <button
            type="button"
            data-testid="goal-completed-btn"
            aria-pressed={Boolean(todayLog.goalCompleted)}
            onClick={() => onUpdateTodayLog({ goalCompleted: !todayLog.goalCompleted })}
            className={`w-full py-2.5 rounded-[7px] border text-[13px] font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
              todayLog.goalCompleted
                ? 'bg-[#7cb992]/15 border-[#7cb992]/55 text-[#8fd0a6] hover:bg-[#7cb992]/20'
                : 'bg-[#1a1d24] border-[#323844] hover:bg-[#232730] hover:border-[#495160] text-[#f2f3f5]'
            }`}
          >
            <Check
              className={`w-4 h-4 ${todayLog.goalCompleted ? 'text-[#8fd0a6]' : 'text-[#949ba8]'}`}
              aria-hidden="true"
            />
            <span>{todayLog.goalCompleted ? 'Completed' : 'Mark completed'}</span>
          </button>

          {/* Reflection */}
          <div className="mt-6 pt-5 border-t border-[#22262e] flex-1 flex flex-col">
            <h4 className="font-display text-[17px] font-medium text-[#f2f3f5] mb-2">
              Break-time reflection
            </h4>
            <p className="text-[12.5px] text-[#949ba8] mb-2">Rate your last session</p>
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
                        filled ? 'fill-[#e54856] text-[#e54856]' : 'fill-[#303642] text-[#303642]'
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
              className="w-full rounded-[7px] bg-[#0d0f13] border border-[#2c313b] px-3.5 py-2.5 text-[13.5px] text-[#f2f3f5] placeholder:text-[#7c8391] focus:outline-none focus:border-[#c81e2c] resize-y mb-3.5"
            />

            <button
              type="button"
              data-testid="reflection-completed-btn"
              aria-pressed={Boolean(todayLog.reflectionCompleted)}
              onClick={() =>
                onUpdateTodayLog({ reflectionCompleted: !todayLog.reflectionCompleted })
              }
              className={`w-full py-2.5 rounded-[7px] border text-[13px] font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
                todayLog.reflectionCompleted
                  ? 'bg-[#7cb992]/15 border-[#7cb992]/55 text-[#8fd0a6] hover:bg-[#7cb992]/20'
                  : 'bg-[#1a1d24] border-[#323844] hover:bg-[#232730] hover:border-[#495160] text-[#f2f3f5]'
              }`}
            >
              <Check
                className={`w-4 h-4 ${todayLog.reflectionCompleted ? 'text-[#8fd0a6]' : 'text-[#949ba8]'}`}
                aria-hidden="true"
              />
              <span>{todayLog.reflectionCompleted ? 'Completed' : 'Mark completed'}</span>
            </button>

            <p className="text-[11.5px] text-[#8b92a0] mt-3 leading-relaxed">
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
