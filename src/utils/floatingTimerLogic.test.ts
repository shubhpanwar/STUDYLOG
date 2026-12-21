import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampFloatingPosition,
  formatTabTimerTitle,
  getDefaultFloatingPosition,
} from './floatingTimerLogic';

test('clampFloatingPosition keeps floating timer inside viewport bounds', () => {
  const widget = { width: 260, height: 84 };
  const viewport = { width: 1280, height: 720 };

  assert.deepEqual(clampFloatingPosition({ x: -50, y: -20 }, widget, viewport, 12), {
    x: 12,
    y: 12,
  });
  assert.deepEqual(clampFloatingPosition({ x: 2000, y: 900 }, widget, viewport, 12), {
    x: 1008,
    y: 624,
  });
  assert.deepEqual(clampFloatingPosition({ x: 400, y: 250 }, widget, viewport, 12), {
    x: 400,
    y: 250,
  });
});

test('getDefaultFloatingPosition docks near bottom-right cleanly on desktop and mobile', () => {
  const desktop = getDefaultFloatingPosition({ width: 260, height: 84 }, { width: 1440, height: 900 }, 20);
  assert.deepEqual(desktop, { x: 1160, y: 796 });

  const mobile = getDefaultFloatingPosition({ width: 240, height: 76 }, { width: 320, height: 640 }, 16);
  assert.deepEqual(mobile, { x: 64, y: 548 });
});

test('formatTabTimerTitle shows live countdown only while running', () => {
  assert.equal(formatTabTimerTitle(1500, 'focus', false), 'Shubh’s World');
  assert.equal(formatTabTimerTitle(1498, 'focus', true), '24:58 · Focus — Shubh’s World');
  assert.equal(formatTabTimerTitle(300, 'break', true), '05:00 · Break — Shubh’s World');
});
