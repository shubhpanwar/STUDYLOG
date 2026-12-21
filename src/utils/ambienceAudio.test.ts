import assert from 'node:assert/strict';
import test from 'node:test';
import { createSilentWavBuffer, normalizeNoiseSamples, perceptualVolume } from './ambienceAudio';

test('normalizeNoiseSamples removes DC offset and hits target RMS without clipping', () => {
  const raw = new Float32Array(2000);
  for (let i = 0; i < raw.length; i += 1) {
    raw[i] = 0.4 + Math.sin(i * 0.13) * 0.02 + Math.cos(i * 0.47) * 0.01;
  }
  const out = normalizeNoiseSamples(raw, 0.24);
  let sum = 0;
  let sumSq = 0;
  let maxAbs = 0;
  for (let i = 0; i < out.length; i += 1) {
    sum += out[i];
    sumSq += out[i] * out[i];
    maxAbs = Math.max(maxAbs, Math.abs(out[i]));
  }
  const mean = sum / out.length;
  const rms = Math.sqrt(sumSq / out.length);
  assert.ok(Math.abs(mean) < 1e-4, `Expected near-zero mean, got ${mean}`);
  assert.ok(Math.abs(rms - 0.24) < 0.02, `Expected RMS near 0.24, got ${rms}`);
  assert.ok(maxAbs <= 0.95, `Expected peak <= 0.95, got ${maxAbs}`);
});

test('perceptualVolume clamps bounds and scales smoothly', () => {
  assert.equal(perceptualVolume(-20), 0);
  assert.equal(perceptualVolume(0), 0);
  assert.equal(perceptualVolume(100), 1);
  assert.equal(perceptualVolume(150), 1);
  const v30 = perceptualVolume(30);
  const v60 = perceptualVolume(60);
  assert.ok(v30 > 0.15 && v30 < 0.25, `Unexpected 30% curve value: ${v30}`);
  assert.ok(v60 > v30 && v60 < 0.65, `Unexpected 60% curve value: ${v60}`);
});

test('createSilentWavBuffer produces a valid 16-bit mono PCM WAV header', () => {
  const buf = createSilentWavBuffer(8000, 0.25);
  assert.equal(buf.byteLength, 44 + 2000 * 2);
  const view = new DataView(buf);
  const tag = (offset: number) =>
    String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3),
    );
  assert.equal(tag(0), 'RIFF');
  assert.equal(tag(8), 'WAVE');
  assert.equal(tag(12), 'fmt ');
  assert.equal(tag(36), 'data');
  assert.equal(view.getUint16(20, true), 1); // PCM
  assert.equal(view.getUint16(22, true), 1); // mono
  assert.equal(view.getUint32(24, true), 8000);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(view.getUint32(40, true), 4000);
});
