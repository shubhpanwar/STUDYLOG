import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GripVertical, Pause, PictureInPicture2, Play, X } from 'lucide-react';
import type { TimerMode } from '../types/club';
import { formatTimerClock } from '../utils/clubLogic';
import {
  clampFloatingPosition,
  getDefaultFloatingPosition,
  type FloatingPosition,
} from '../utils/floatingTimerLogic';

const STORAGE_KEY = 'shubh_floating_timer_pos_v1';
const WIDGET_WIDTH = 264;
const WIDGET_HEIGHT = 66;
const VIEWPORT_MARGIN = 12;

interface FloatingTimerOverlayProps {
  visible: boolean;
  secondsLeft: number;
  progressPct: number;
  mode: TimerMode;
  isRunning: boolean;
  isPiPOpen: boolean;
  onToggleRun: () => void;
  onTogglePiP: () => void;
  onClose: () => void;
  onJumpToTimer?: () => void;
}

function readInitialPosition(): FloatingPosition {
  const viewport =
    typeof window !== 'undefined'
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1280, height: 720 };
  const widget = { width: WIDGET_WIDTH, height: WIDGET_HEIGHT };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FloatingPosition>;
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        return clampFloatingPosition(
          { x: parsed.x, y: parsed.y },
          widget,
          viewport,
          VIEWPORT_MARGIN,
        );
      }
    }
  } catch {
    // Ignore storage read errors (private browsing / restricted storage)
  }

  return getDefaultFloatingPosition(widget, viewport, 20);
}

function savePosition(pos: FloatingPosition): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // Ignore storage write errors
  }
}

export function FloatingTimerOverlay({
  visible,
  secondsLeft,
  progressPct,
  mode,
  isRunning,
  isPiPOpen,
  onToggleRun,
  onTogglePiP,
  onClose,
  onJumpToTimer,
}: FloatingTimerOverlayProps) {
  const [pos, setPos] = useState<FloatingPosition>(readInitialPosition);
  const [dragging, setDragging] = useState<boolean>(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<FloatingPosition>(pos);
  posRef.current = pos;

  // Keep the floating timer strictly inside the visible viewport on open and resize
  useEffect(() => {
    const clampToViewport = () => {
      const rect = cardRef.current?.getBoundingClientRect();
      const widget = {
        width: rect?.width || WIDGET_WIDTH,
        height: rect?.height || WIDGET_HEIGHT,
      };
      setPos((prev) =>
        clampFloatingPosition(
          prev,
          widget,
          { width: window.innerWidth, height: window.innerHeight },
          VIEWPORT_MARGIN,
        ),
      );
    };

    if (visible) {
      clampToViewport();
    }
    window.addEventListener('resize', clampToViewport);
    return () => window.removeEventListener('resize', clampToViewport);
  }, [visible]);

  if (!visible || typeof document === 'undefined') return null;

  const isFocus = mode === 'focus';
  const strokeColor = isFocus ? '#c81e2c' : '#7cb992';
  const labelColor = isFocus ? 'text-[#e54856]' : 'text-[#8fd0a6]';
  const miniRadius = 15;
  const miniCircumference = 2 * Math.PI * miniRadius;
  const miniOffset =
    miniCircumference * (1 - Math.max(0, Math.min(100, progressPct)) / 100);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: posRef.current.x,
      originY: posRef.current.y,
      moved: false,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      drag.moved = true;
    }

    const rect = cardRef.current?.getBoundingClientRect();
    const widget = {
      width: rect?.width || WIDGET_WIDTH,
      height: rect?.height || WIDGET_HEIGHT,
    };
    const next = clampFloatingPosition(
      { x: drag.originX + dx, y: drag.originY + dy },
      widget,
      { width: window.innerWidth, height: window.innerHeight },
      VIEWPORT_MARGIN,
    );
    setPos(next);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already lost
    }
    const wasMoved = drag.moved;
    dragRef.current = null;
    setDragging(false);

    if (wasMoved) {
      savePosition(posRef.current);
    } else if (onJumpToTimer) {
      onJumpToTimer();
    }
  };

  const stopButtonPointer = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  };

  const statusText = isRunning ? (isFocus ? 'Focus' : 'Break') : 'Paused';

  return createPortal(
    <div
      ref={cardRef}
      data-testid="floating-timer-overlay"
      role="region"
      aria-label="Floating study timer"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        width: `${WIDGET_WIDTH}px`,
      }}
      className={`fixed left-0 top-0 z-50 flex items-center gap-2.5 pl-1.5 pr-2 py-2.5 rounded-[10px] bg-[#13151a]/95 backdrop-blur-md border border-t-white/10 shadow-2xl shadow-black/75 select-none ${
        dragging
          ? 'border-[#c81e2c]/70 cursor-grabbing'
          : 'border-[#323844]'
      }`}
    >
      {/* Draggable left surface: grip + mini dial + clock */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        title="Drag to move anywhere on screen"
        className={`flex items-center gap-2 min-w-0 flex-1 touch-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <GripVertical
          className="w-3.5 h-3.5 text-[#6d7584] shrink-0"
          aria-hidden="true"
        />

        {/* Mini Sport Chrono ring */}
        <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
          <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            aria-hidden="true"
            className="absolute inset-0"
          >
            <circle
              cx="18"
              cy="18"
              r={miniRadius}
              fill="none"
              stroke="#262b35"
              strokeWidth="2.75"
            />
            <circle
              cx="18"
              cy="18"
              r={miniRadius}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeDasharray={miniCircumference}
              strokeDashoffset={miniOffset}
              transform="rotate(-90 18 18)"
              className="transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <span
            className={`relative w-1.5 h-1.5 rounded-full ${
              isRunning
                ? isFocus
                  ? 'bg-[#e54856]'
                  : 'bg-[#8fd0a6]'
                : 'bg-[#6d7584]'
            }`}
          />
        </div>

        <div className="min-w-0">
          <p
            className={`text-[10.5px] font-semibold uppercase tracking-[0.07em] leading-none mb-1 ${labelColor}`}
          >
            {statusText}
          </p>
          <p
            data-testid="floating-timer-clock"
            className="font-mono text-[18px] font-semibold text-[#f2f3f5] leading-none tabular-nums tracking-tight"
          >
            {formatTimerClock(secondsLeft)}
          </p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onPointerDown={stopButtonPointer}
          onClick={onToggleRun}
          aria-label={isRunning ? 'Pause floating timer' : 'Resume floating timer'}
          className="w-8 h-8 rounded-[7px] bg-[#f2f3f5] text-[#0b0c0f] hover:bg-white flex items-center justify-center transition-colors cursor-pointer"
        >
          {isRunning ? (
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Play className="w-3.5 h-3.5 translate-x-[0.5px]" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onPointerDown={stopButtonPointer}
          onClick={onTogglePiP}
          aria-label={
            isPiPOpen ? 'Close floating app window' : 'Float timer over other apps'
          }
          aria-pressed={isPiPOpen}
          title={
            isPiPOpen ? 'Close float-over-apps window' : 'Float over other apps (PiP)'
          }
          className={`w-8 h-8 rounded-[7px] border flex items-center justify-center transition-colors cursor-pointer ${
            isPiPOpen
              ? 'border-[#c81e2c]/70 bg-[#c81e2c]/15 text-[#e54856]'
              : 'border-[#2c313b] bg-[#0d0f13] text-[#c9ced6] hover:text-[#f2f3f5] hover:border-[#495160]'
          }`}
        >
          <PictureInPicture2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onPointerDown={stopButtonPointer}
          onClick={onClose}
          aria-label="Hide floating timer"
          title="Hide mini timer"
          className="w-7 h-7 rounded-[7px] text-[#949ba8] hover:text-[#f2f3f5] hover:bg-[#1e222a] flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>,
    document.body,
  );
}
