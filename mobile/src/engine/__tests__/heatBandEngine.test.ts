import { HeatBandEngine, DEFAULT_BAND_CONFIG } from '../heatBandEngine';
import type { HeatQuestionsConfig } from '../../contentEngine/schemas';
import { DEFAULT_HEAT_QUESTIONS } from '../../contentEngine/defaults';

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

const heatConfig: HeatQuestionsConfig = DEFAULT_HEAT_QUESTIONS;

console.log('HeatBandEngine Tests\n');

test('initial state is low band with zero metrics', () => {
  const engine = new HeatBandEngine();
  const snap = engine.feedReading(0, 1000);
  assert(snap.band === 'low', `band should be low, got ${snap.band}`);
  assert(snap.smoothedPercent === 0, `smoothedPercent should be 0, got ${snap.smoothedPercent}`);
  assert(snap.interventionDue === null, 'interventionDue should be null without config');
  assert(snap.bandSeconds.lowSeconds === 1, `lowSeconds should be 1, got ${snap.bandSeconds.lowSeconds}`);
  assert(snap.bandSeconds.midSeconds === 0, 'midSeconds should be 0');
  assert(snap.bandSeconds.highSeconds === 0, 'highSeconds should be 0');
});

test('first reading sets smoothedPercent to input value', () => {
  const engine = new HeatBandEngine();
  const snap = engine.feedReading(0.3, 1000);
  assert(snap.smoothedPercent === 0.3, `smoothedPercent should be 0.3, got ${snap.smoothedPercent}`);
});

test('EMA smoothing applies after first reading', () => {
  const engine = new HeatBandEngine();
  engine.feedReading(0.5, 1000);
  const snap = engine.feedReading(0.8, 2000);
  const expected = DEFAULT_BAND_CONFIG.emaAlpha * 0.8 + (1 - DEFAULT_BAND_CONFIG.emaAlpha) * 0.5;
  const rounded = Math.round(expected * 1000) / 1000;
  assert(snap.smoothedPercent === rounded, `smoothedPercent should be ${rounded}, got ${snap.smoothedPercent}`);
});

test('band transitions require sustained readings (hysteresis)', () => {
  const engine = new HeatBandEngine();
  engine.feedReading(0, 0);

  for (let i = 1; i <= 2; i++) {
    const snap = engine.feedReading(0.9, i * 1000, 1);
    if (i < DEFAULT_BAND_CONFIG.sustainSeconds) {
      assert(snap.band !== 'high', `band should NOT be high after only ${i} seconds`);
    }
  }

  for (let i = 3; i <= 10; i++) {
    engine.feedReading(0.95, i * 1000, 1);
  }
  const final = engine.feedReading(0.95, 11000, 1);
  assert(final.band !== 'low', `band should have transitioned from low, currently ${final.band}`);
});

test('band stays stable with hysteresis margin', () => {
  const engine = new HeatBandEngine();
  engine.feedReading(0, 0);

  for (let i = 1; i <= 10; i++) {
    engine.feedReading(0.35, i * 1000, 1);
  }

  const snap = engine.feedReading(0.18, 11000, 1);
  assert(snap.band === 'mid', `should stay mid due to hysteresis, got ${snap.band}`);
});

test('band seconds accumulate correctly', () => {
  const engine = new HeatBandEngine();
  for (let i = 0; i < 5; i++) {
    engine.feedReading(0.1, i * 1000, 1);
  }
  const secs = engine.getBandSeconds();
  assert(secs.lowSeconds === 5, `lowSeconds should be 5, got ${secs.lowSeconds}`);
  assert(secs.midSeconds === 0, `midSeconds should be 0, got ${secs.midSeconds}`);
  assert(secs.highSeconds === 0, `highSeconds should be 0, got ${secs.highSeconds}`);
});

test('intervention fires when heat config is set and cooldown elapsed', () => {
  const engine = new HeatBandEngine();
  engine.setHeatConfig(heatConfig);

  const snap = engine.feedReading(0.1, 70000, 1);
  assert(snap.interventionDue !== null, 'interventionDue should not be null after cooldown');
  assert(snap.interventionDue!.questionId === 'low_feeling_word',
    `should pick low_feeling_word, got ${snap.interventionDue?.questionId}`);
});

test('intervention respects cooldown period', () => {
  const engine = new HeatBandEngine();
  engine.setHeatConfig(heatConfig);

  const snap1 = engine.feedReading(0.1, 61000, 1);
  assert(snap1.interventionDue !== null, 'first intervention should fire after initial cooldown (61s > 60s)');

  engine.dismissIntervention(snap1.interventionDue!.id, 'low', 61000);

  const snap2 = engine.feedReading(0.1, 80000, 1);
  assert(snap2.interventionDue === null, 'should be on cooldown (19s < 60s)');

  const snap3 = engine.feedReading(0.1, 122000, 1);
  assert(snap3.interventionDue !== null, 'should fire after cooldown elapsed (61s > 60s)');
});

test('used interventions cycle to next priority', () => {
  const engine = new HeatBandEngine();
  engine.setHeatConfig(heatConfig);

  const snap1 = engine.feedReading(0.1, 61000, 1);
  assert(snap1.interventionDue!.id === 'low_reflect_1', `first should be low_reflect_1, got ${snap1.interventionDue?.id}`);

  engine.dismissIntervention('low_reflect_1', 'low', 61000);

  const snap2 = engine.feedReading(0.1, 122000, 1);
  assert(snap2.interventionDue!.id === 'low_intent_1', `second should be low_intent_1, got ${snap2.interventionDue?.id}`);
});

test('recordIntervention stores entry in log', () => {
  const engine = new HeatBandEngine();
  engine.setHeatConfig(heatConfig);

  const fakeTs = { toMillis: () => 5000 } as any;

  engine.recordIntervention({
    ts: fakeTs,
    band: 'low',
    interventionId: 'low_reflect_1',
    questionId: 'low_feeling_word',
    answerType: 'single',
    answerValue: 'calm',
  });

  assert(engine.getInterventionCount() === 1, `intervention count should be 1, got ${engine.getInterventionCount()}`);
  const log = engine.getInterventionLog();
  assert(log[0].answerValue === 'calm', `answer should be calm, got ${log[0].answerValue}`);
});

test('heat samples are collected at configured interval', () => {
  const engine = new HeatBandEngine();

  engine.feedReading(0.5, 0, 1);
  engine.feedReading(0.5, 3000, 1);
  engine.feedReading(0.5, 5000, 1);
  engine.feedReading(0.5, 8000, 1);
  engine.feedReading(0.5, 10000, 1);

  const samples = engine.getSamples();
  assert(samples.length === 3, `should have 3 samples (at 0, 5000, 10000), got ${samples.length}`);
});

test('reset clears all state', () => {
  const engine = new HeatBandEngine();
  engine.setHeatConfig(heatConfig);
  engine.feedReading(0.8, 1000, 1);
  engine.feedReading(0.8, 2000, 1);

  engine.reset();

  const snap = engine.feedReading(0, 0);
  assert(snap.band === 'low', `band should be low after reset, got ${snap.band}`);
  assert(snap.smoothedPercent === 0, `smoothedPercent should be 0 after reset, got ${snap.smoothedPercent}`);
  assert(engine.getInterventionCount() === 0, 'intervention count should be 0 after reset');
  assert(engine.getSamples().length === 1, `samples should have 1 entry after reset reading, got ${engine.getSamples().length}`);
});

test('buildAIContext returns structured data', () => {
  const engine = new HeatBandEngine();
  engine.setHeatConfig(heatConfig);
  engine.feedReading(0.3, 0, 1);
  engine.feedReading(0.3, 5000, 1);

  const fakeTs = { toMillis: () => 5000 } as any;
  engine.recordIntervention({
    ts: fakeTs,
    band: 'low',
    interventionId: 'low_reflect_1',
    questionId: 'low_feeling_word',
    answerType: 'single',
    answerValue: 'stressed',
  });

  const ctx = engine.buildAIContext();
  assert(ctx.interventionCount === 1, `interventionCount should be 1, got ${ctx.interventionCount}`);
  assert(ctx.interventionSummary.length === 1, `summary length should be 1, got ${ctx.interventionSummary.length}`);
  assert(ctx.interventionSummary[0].answer === 'stressed', `answer should be stressed, got ${ctx.interventionSummary[0].answer}`);
  assert(ctx.heatSamples.length === 2, `samples should be 2, got ${ctx.heatSamples.length}`);
  assert(ctx.bandSeconds.lowSeconds === 2, `lowSeconds should be 2, got ${ctx.bandSeconds.lowSeconds}`);
});

test('clamping prevents values outside 0-1 range', () => {
  const engine = new HeatBandEngine();
  const snap1 = engine.feedReading(-0.5, 1000);
  assert(snap1.smoothedPercent === 0, `negative should clamp to 0, got ${snap1.smoothedPercent}`);

  const engine2 = new HeatBandEngine();
  const snap2 = engine2.feedReading(1.5, 1000);
  assert(snap2.smoothedPercent === 1, `above 1 should clamp to 1, got ${snap2.smoothedPercent}`);
});

test('getCurrentBand returns current band', () => {
  const engine = new HeatBandEngine();
  engine.feedReading(0.1, 1000);
  assert(engine.getCurrentBand() === 'low', `should be low, got ${engine.getCurrentBand()}`);
});

console.log(`\n\nResults: ${passed} passed, ${failed} failed out of ${passed + failed} assertions`);

if (failed > 0) {
  process.exit(1);
}
