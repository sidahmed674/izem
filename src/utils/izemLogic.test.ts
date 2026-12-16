import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSixPackPrice,
  wrapIndex,
  shortestDirection,
  signedStepDelta,
  computePourMetrics,
  computeReadWordStates,
  getContrastTextColor,
  computeAlgiersStatus,
} from './izemLogic';

test('six-pack price applies 12% discount and rounds up to end in 9 DA', () => {
  assert.deepEqual(calculateSixPackPrice([]), { rawTotal: 0, packPrice: 0, savings: 0 });
  // 4 x 150 + 2 x 180 = 960 DA -> *0.88 = 844.8 -> ceil((845.8)/10)*10 - 1 = 849 DA
  const mixed = calculateSixPackPrice([140, 150, 150, 150, 180, 180]);
  assert.equal(mixed.rawTotal, 950);
  assert.equal(mixed.packPrice % 10, 9);
  assert.equal(mixed.packPrice, 839);
  assert.equal(mixed.savings, 111);
});

test('wrapIndex and shortestDirection handle circular slider bounds', () => {
  assert.equal(wrapIndex(-1, 6), 5);
  assert.equal(wrapIndex(7, 6), 1);
  assert.equal(shortestDirection(0, 1, 6), 1);
  assert.equal(shortestDirection(0, 5, 6), -1);
  assert.equal(signedStepDelta(0, 5, 6), -1);
  assert.equal(signedStepDelta(5, 1, 6), 2);
});

test('computePourMetrics starts empty, flows mid-pour, and ends full with foam head', () => {
  const start = computePourMetrics(0);
  assert.equal(start.fill, 0);
  assert.equal(start.head, 0);
  assert.equal(start.flow, 0);

  const mid = computePourMetrics(0.5);
  assert.ok(mid.fill > 0.4 && mid.fill < 0.7);
  assert.equal(mid.flow, 1);

  const end = computePourMetrics(1);
  assert.equal(end.fill, 1);
  assert.ok(Math.abs(end.head - 0.12) < 1e-6);
  assert.equal(end.flow, 0);
});

test('computeReadWordStates lights words progressively left-to-right', () => {
  const early = computeReadWordStates(0, 20);
  assert.equal(early.wordsReadCount, 0);
  assert.equal(early.words[0].lit, 0);

  const mid = computeReadWordStates(0.5, 20);
  assert.ok(mid.wordsReadCount > 5 && mid.wordsReadCount < 16);

  const done = computeReadWordStates(0.95, 20);
  assert.equal(done.wordsReadCount, 20);
  assert.equal(done.words[19].lit, 1);
});

test('getContrastTextColor picks dark ink on bright gold and cream on deep plum', () => {
  assert.equal(getContrastTextColor('#e09f00'), '#16120e');
  assert.equal(getContrastTextColor('#9b287b'), '#f2ece1');
});

test('computeAlgiersStatus returns deterministic open/closed message', () => {
  // 2026-12-16 14:00 UTC is 15:00 in Africa/Algiers (Wednesday) -> Open
  const wedOpen = computeAlgiersStatus(new Date('2026-12-16T14:00:00Z'));
  assert.equal(wedOpen.isOpen, true);
  assert.match(wedOpen.label, /Open now/);

  // 2026-12-16 22:00 UTC is 23:00 in Africa/Algiers -> Closed
  const wedClosed = computeAlgiersStatus(new Date('2026-12-16T22:00:00Z'));
  assert.equal(wedClosed.isOpen, false);
});
