import type { TimerMode } from '../types/club';
import { formatTimerClock } from './clubLogic';

export interface FloatingPosition {
  x: number;
  y: number;
}

export interface FloatingBounds {
  width: number;
  height: number;
}

/**
 * Keeps a floating timer strictly within the visible viewport with a margin
 * so it can never be dragged off-screen or lost on window resize.
 */
export function clampFloatingPosition(
  pos: FloatingPosition,
  widget: FloatingBounds,
  viewport: FloatingBounds,
  margin = 12,
): FloatingPosition {
  const maxX = Math.max(margin, viewport.width - widget.width - margin);
  const maxY = Math.max(margin, viewport.height - widget.height - margin);
  return {
    x: Math.round(Math.min(Math.max(margin, pos.x), maxX)),
    y: Math.round(Math.min(Math.max(margin, pos.y), maxY)),
  };
}

export function getDefaultFloatingPosition(
  widget: FloatingBounds,
  viewport: FloatingBounds,
  margin = 20,
): FloatingPosition {
  return clampFloatingPosition(
    {
      x: viewport.width - widget.width - margin,
      y: viewport.height - widget.height - margin,
    },
    widget,
    viewport,
    margin,
  );
}

export function formatTabTimerTitle(
  secondsLeft: number,
  mode: TimerMode,
  isRunning: boolean,
): string {
  if (!isRunning) return 'Shubh’s World';
  const label = mode === 'focus' ? 'Focus' : 'Break';
  return `${formatTimerClock(secondsLeft)} · ${label} — Shubh’s World`;
}

export interface TimerCanvasState {
  secondsLeft: number;
  progressPct: number;
  mode: TimerMode;
  isRunning: boolean;
}

/**
 * Renders a crisp Sport Chrono style timer frame onto a canvas so Safari,
 * iPhone iOS, and Firefox can float the timer over other apps via Video PiP.
 */
export function renderTimerCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TimerCanvasState,
): void {
  const accent = state.mode === 'focus' ? '#c81e2c' : '#7cb992';
  const accentText = state.mode === 'focus' ? '#e54856' : '#8fd0a6';

  // Obsidian background
  ctx.fillStyle = '#0b0c0f';
  ctx.fillRect(0, 0, width, height);

  // Subtle top studio gradient
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    20,
    width * 0.5,
    height * 0.45,
    width * 0.58,
  );
  grad.addColorStop(0, state.mode === 'focus' ? 'rgba(200,30,44,0.14)' : 'rgba(124,185,146,0.12)');
  grad.addColorStop(1, 'rgba(11,12,15,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Circular dial centered
  const cx = width / 2;
  const cy = height / 2 + 2;
  const radius = Math.min(width, height) * 0.38;

  // Radial tick marks
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 6 === 0;
    const rOuter = radius - 10;
    const rInner = isMajor ? radius - 22 : radius - 16;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner);
    ctx.lineTo(cx + Math.cos(angle) * rOuter, cy + Math.sin(angle) * rOuter);
    ctx.strokeStyle = isMajor ? '#6d7584' : '#2d333f';
    ctx.lineWidth = isMajor ? 2.5 : 1.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Track circle
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#252a34';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Progress arc
  const pct = Math.max(0, Math.min(100, state.progressPct)) / 100;
  if (pct > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Mode label
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accentText;
  ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
  const modeLabel = state.isRunning
    ? state.mode === 'focus'
      ? 'FOCUS'
      : 'BREAK'
    : 'PAUSED';
  ctx.fillText(modeLabel, cx, cy - 38);

  // Clock digits
  ctx.fillStyle = '#f2f3f5';
  ctx.font = '700 58px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(formatTimerClock(state.secondsLeft), cx, cy + 4);

  // Percentage caption
  ctx.fillStyle = '#949ba8';
  ctx.font = '500 16px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`${Math.round(state.progressPct)}% complete`, cx, cy + 48);
}
