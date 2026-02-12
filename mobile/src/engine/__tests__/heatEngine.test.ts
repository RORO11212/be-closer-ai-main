import { HeatEngine, DEFAULT_HEAT_CONFIG } from '../heatEngine';

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`  FAIL: ${message}`);
  }
}

function test(name: string, fn: () => void) {
  console.log(`\n  ${name}`);
  fn();
}

console.log('HeatEngine Tests\n');

test('initial state is calm with zero metrics', () => {
  const engine = new HeatEngine();
  const snap = engine.getSnapshot();
  assert(snap.heatState === 'calm', 'state should be calm');
  assert(snap.smoothedLevel === 0, 'smoothedLevel should be 0');
  assert(snap.breakTriggered === false, 'breakTriggered should be false');
  assert(snap.peakLevel === 0, 'peakLevel should be 0');
  assert(snap.avgLevel === 0, 'avgLevel should be 0');
  assert(snap.timeInHigh === 0, 'timeInHigh should be 0');
  assert(snap.timeInDangerous === 0, 'timeInDangerous should be 0');
});

test('first tick sets smoothedLevel to rawLevel', () => {
  const engine = new HeatEngine();
  const snap = engine.tick(50);
  assert(snap.smoothedLevel === 50, `smoothedLevel should be 50, got ${snap.smoothedLevel}`);
  assert(snap.peakLevel === 50, 'peakLevel should be 50');
});

test('EMA smoothing reduces noise', () => {
  const engine = new HeatEngine();
  engine.tick(40);
  const snap = engine.tick(80);
  const expected = 0.3 * 80 + 0.7 * 40;
  assert(snap.smoothedLevel === Math.round(expected * 10) / 10, `smoothedLevel should be ${expected}, got ${snap.smoothedLevel}`);
});

test('stays calm below t1 threshold (35)', () => {
  const engine = new HeatEngine();
  for (let i = 0; i < 10; i++) {
    engine.tick(30);
  }
  assert(engine.getCurrentState() === 'calm', 'should stay calm at 30dB');
});

test('transitions to rising above t1 after sustain period', () => {
  const engine = new HeatEngine();
  for (let i = 0; i < 20; i++) {
    engine.tick(45);
  }
  assert(engine.getCurrentState() === 'rising', `should be rising after sustained 45dB, got ${engine.getCurrentState()}`);
});

test('transitions to high above t2 after sustain period', () => {
  const engine = new HeatEngine();
  for (let i = 0; i < 30; i++) {
    engine.tick(65);
  }
  assert(engine.getCurrentState() === 'high', `should be high after sustained 65dB, got ${engine.getCurrentState()}`);
});

test('transitions to dangerous above t3', () => {
  const engine = new HeatEngine();
  for (let i = 0; i < 30; i++) {
    engine.tick(85);
  }
  assert(engine.getCurrentState() === 'dangerous', `should be dangerous after sustained 85dB, got ${engine.getCurrentState()}`);
});

test('hysteresis: de-escalation takes longer than escalation', () => {
  const engine = new HeatEngine();
  for (let i = 0; i < 30; i++) {
    engine.tick(85);
  }
  assert(engine.getCurrentState() === 'dangerous', 'should be dangerous');

  for (let i = 0; i < 3; i++) {
    engine.tick(20);
  }
  assert(engine.getCurrentState() !== 'calm', 'should NOT be calm after only 3s of low readings');
});

test('break triggers on dangerous state', () => {
  const engine = new HeatEngine();
  let breakTriggered = false;
  for (let i = 0; i < 30; i++) {
    const snap = engine.tick(85);
    if (snap.breakTriggered) breakTriggered = true;
  }
  assert(breakTriggered, 'break should trigger when dangerous state reached');
});

test('break triggers after sustained high (10s)', () => {
  const engine = new HeatEngine();
  let breakTriggered = false;
  for (let i = 0; i < 40; i++) {
    const snap = engine.tick(60);
    if (snap.breakTriggered) breakTriggered = true;
  }
  assert(breakTriggered, 'break should trigger after sustained high for 10+ seconds');
});

test('acknowledgeBreak resets continuous high counter', () => {
  const engine = new HeatEngine();
  for (let i = 0; i < 30; i++) {
    engine.tick(85);
  }
  engine.acknowledgeBreak();
  for (let i = 0; i < 5; i++) {
    engine.tick(30);
  }
  const snap = engine.getSnapshot();
  assert(snap.breakTriggered === false, 'break should not re-trigger after acknowledge and calm readings');
});

test('reset returns to initial state', () => {
  const engine = new HeatEngine();
  for (let i = 0; i < 30; i++) {
    engine.tick(85);
  }
  engine.reset();
  const snap = engine.getSnapshot();
  assert(snap.heatState === 'calm', 'state should be calm after reset');
  assert(snap.smoothedLevel === 0, 'smoothedLevel should be 0');
  assert(snap.peakLevel === 0, 'peakLevel should be 0');
  assert(snap.avgLevel === 0, 'avgLevel should be 0');
});

test('peakLevel tracks maximum', () => {
  const engine = new HeatEngine();
  engine.tick(30);
  engine.tick(90);
  engine.tick(50);
  const snap = engine.getSnapshot();
  assert(snap.peakLevel === 90, `peakLevel should be 90, got ${snap.peakLevel}`);
});

test('avgLevel is arithmetic mean of raw readings', () => {
  const engine = new HeatEngine();
  engine.tick(30);
  engine.tick(50);
  engine.tick(70);
  const snap = engine.getSnapshot();
  assert(snap.avgLevel === 50, `avgLevel should be 50, got ${snap.avgLevel}`);
});

test('timeInHigh accumulates when in high state', () => {
  const engine = new HeatEngine();
  for (let i = 0; i < 30; i++) {
    engine.tick(65);
  }
  const snap = engine.getSnapshot();
  assert(snap.timeInHigh > 0, `timeInHigh should be > 0, got ${snap.timeInHigh}`);
});

test('custom config overrides defaults', () => {
  const engine = new HeatEngine({ emaAlpha: 0.5, thresholds: { t1: 20, t2: 40, t3: 60 } });
  for (let i = 0; i < 20; i++) {
    engine.tick(50);
  }
  assert(engine.getCurrentState() === 'high', `should be high with custom thresholds, got ${engine.getCurrentState()}`);
});

console.log(`\n  Results: ${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
