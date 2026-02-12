import type { HeatBand, InterventionEntry, HeatSampleEntry } from '../firestore/schema';
import type { HeatQuestionsConfig, HeatInterventionRef } from '../contentEngine';

export interface HeatBandConfig {
  lowThreshold: number;
  highThreshold: number;
  hysteresisMargin: number;
  emaAlpha: number;
  sustainSeconds: number;
  sampleIntervalMs: number;
}

export const DEFAULT_BAND_CONFIG: HeatBandConfig = {
  lowThreshold: 0.2,
  highThreshold: 0.5,
  hysteresisMargin: 0.05,
  emaAlpha: 0.3,
  sustainSeconds: 3,
  sampleIntervalMs: 5000,
};

const BAND_ORDER: Record<HeatBand, number> = { low: 0, mid: 1, high: 2 };

export interface BandSnapshot {
  band: HeatBand;
  smoothedPercent: number;
  interventionDue: HeatInterventionRef | null;
  bandSeconds: { lowSeconds: number; midSeconds: number; highSeconds: number };
}

function rawPercentToBand(percent: number, config: HeatBandConfig): HeatBand {
  if (percent >= config.highThreshold) return 'high';
  if (percent >= config.lowThreshold) return 'mid';
  return 'low';
}

function bandWithHysteresis(
  percent: number,
  currentBand: HeatBand,
  config: HeatBandConfig,
): HeatBand {
  const margin = config.hysteresisMargin;

  if (currentBand === 'low') {
    if (percent >= config.highThreshold + margin) return 'high';
    if (percent >= config.lowThreshold + margin) return 'mid';
    return 'low';
  }

  if (currentBand === 'mid') {
    if (percent >= config.highThreshold + margin) return 'high';
    if (percent < config.lowThreshold - margin) return 'low';
    return 'mid';
  }

  if (percent < config.lowThreshold - margin) return 'low';
  if (percent < config.highThreshold - margin) return 'mid';
  return 'high';
}

export class HeatBandEngine {
  private config: HeatBandConfig;
  private heatConfig: HeatQuestionsConfig | null = null;

  private smoothedPercent: number = 0;
  private currentBand: HeatBand = 'low';
  private pendingBand: HeatBand | null = null;
  private pendingSustain: number = 0;
  private readingCount: number = 0;

  private lowSeconds: number = 0;
  private midSeconds: number = 0;
  private highSeconds: number = 0;

  private lastInterventionByBand: Record<HeatBand, number> = {
    low: 0,
    mid: 0,
    high: 0,
  };

  private usedInterventionIds: Set<string> = new Set();
  private interventionLog: InterventionEntry[] = [];
  private samples: HeatSampleEntry[] = [];
  private lastSampleTs: number = -Infinity;

  constructor(config: Partial<HeatBandConfig> = {}) {
    this.config = { ...DEFAULT_BAND_CONFIG, ...config };
  }

  setHeatConfig(heatConfig: HeatQuestionsConfig): void {
    this.heatConfig = heatConfig;
  }

  reset(): void {
    this.smoothedPercent = 0;
    this.currentBand = 'low';
    this.pendingBand = null;
    this.pendingSustain = 0;
    this.readingCount = 0;
    this.lowSeconds = 0;
    this.midSeconds = 0;
    this.highSeconds = 0;
    this.lastInterventionByBand = { low: 0, mid: 0, high: 0 };
    this.usedInterventionIds = new Set();
    this.interventionLog = [];
    this.samples = [];
    this.lastSampleTs = -Infinity;
  }

  feedReading(rawPercent: number, nowMs: number, deltaSeconds: number = 1): BandSnapshot {
    const clamped = Math.max(0, Math.min(1, rawPercent));

    if (this.readingCount === 0) {
      this.smoothedPercent = clamped;
    } else {
      this.smoothedPercent =
        this.config.emaAlpha * clamped +
        (1 - this.config.emaAlpha) * this.smoothedPercent;
    }
    this.readingCount++;

    if (nowMs - this.lastSampleTs >= this.config.sampleIntervalMs) {
      this.samples.push({
        ts: { toMillis: () => nowMs } as any,
        value: Math.round(this.smoothedPercent * 100),
      });
      this.lastSampleTs = nowMs;
    }

    const targetBand = bandWithHysteresis(this.smoothedPercent, this.currentBand, this.config);

    if (targetBand !== this.currentBand) {
      if (this.pendingBand === targetBand) {
        this.pendingSustain += deltaSeconds;
        if (this.pendingSustain >= this.config.sustainSeconds) {
          this.currentBand = targetBand;
          this.pendingBand = null;
          this.pendingSustain = 0;
        }
      } else {
        this.pendingBand = targetBand;
        this.pendingSustain = deltaSeconds;
      }
    } else {
      this.pendingBand = null;
      this.pendingSustain = 0;
    }

    switch (this.currentBand) {
      case 'low':
        this.lowSeconds += deltaSeconds;
        break;
      case 'mid':
        this.midSeconds += deltaSeconds;
        break;
      case 'high':
        this.highSeconds += deltaSeconds;
        break;
    }

    const interventionDue = this.checkIntervention(nowMs);

    return {
      band: this.currentBand,
      smoothedPercent: Math.round(this.smoothedPercent * 1000) / 1000,
      interventionDue,
      bandSeconds: {
        lowSeconds: this.lowSeconds,
        midSeconds: this.midSeconds,
        highSeconds: this.highSeconds,
      },
    };
  }

  private checkIntervention(nowMs: number): HeatInterventionRef | null {
    if (!this.heatConfig) return null;

    const band = this.currentBand;
    const cooldownMs = (this.heatConfig.cooldowns[band] ?? 60) * 1000;
    const lastAt = this.lastInterventionByBand[band];

    if (nowMs - lastAt < cooldownMs) return null;

    const bandConfig = this.heatConfig.bands[band];
    if (!bandConfig) return null;

    const sorted = [...bandConfig.interventions].sort((a, b) => a.priority - b.priority);

    for (const ref of sorted) {
      if (!this.usedInterventionIds.has(ref.id)) {
        return ref;
      }
    }

    const leastRecentlyUsed = sorted[0];
    if (leastRecentlyUsed) return leastRecentlyUsed;

    return null;
  }

  recordIntervention(entry: InterventionEntry): void {
    this.interventionLog.push(entry);
    this.usedInterventionIds.add(entry.interventionId);
    const tsMs = typeof (entry.ts as any).toMillis === 'function'
      ? (entry.ts as any).toMillis()
      : Date.now();
    this.lastInterventionByBand[entry.band] = tsMs;
  }

  dismissIntervention(interventionId: string, band: HeatBand, nowMs: number): void {
    this.usedInterventionIds.add(interventionId);
    this.lastInterventionByBand[band] = nowMs;
  }

  getCurrentBand(): HeatBand {
    return this.currentBand;
  }

  getBandSeconds(): { lowSeconds: number; midSeconds: number; highSeconds: number } {
    return {
      lowSeconds: this.lowSeconds,
      midSeconds: this.midSeconds,
      highSeconds: this.highSeconds,
    };
  }

  getInterventionLog(): InterventionEntry[] {
    return [...this.interventionLog];
  }

  getSamples(): HeatSampleEntry[] {
    return [...this.samples];
  }

  getInterventionCount(): number {
    return this.interventionLog.length;
  }

  buildAIContext(): {
    bandSeconds: { lowSeconds: number; midSeconds: number; highSeconds: number };
    interventionCount: number;
    interventionSummary: Array<{ band: string; questionId: string; answer: any }>;
    heatSamples: Array<{ ts: number; value: number }>;
  } {
    return {
      bandSeconds: this.getBandSeconds(),
      interventionCount: this.interventionLog.length,
      interventionSummary: this.interventionLog.map((e) => ({
        band: e.band,
        questionId: e.questionId,
        answer: e.answerValue,
      })),
      heatSamples: this.samples.map((s) => ({
        ts: typeof (s.ts as any).toMillis === 'function' ? (s.ts as any).toMillis() : 0,
        value: s.value,
      })),
    };
  }
}
