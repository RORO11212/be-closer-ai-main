import type { HeatState } from '../firestore/schema';

export interface HeatConfig {
  emaAlpha: number;
  thresholds: { t1: number; t2: number; t3: number };
  sustainUpSeconds: number;
  sustainDownSeconds: number;
  breakTriggerHighSeconds: number;
}

export const DEFAULT_HEAT_CONFIG: HeatConfig = {
  emaAlpha: 0.3,
  thresholds: { t1: 35, t2: 55, t3: 75 },
  sustainUpSeconds: 3,
  sustainDownSeconds: 4,
  breakTriggerHighSeconds: 10,
};

export interface HeatSnapshot {
  heatState: HeatState;
  smoothedLevel: number;
  breakTriggered: boolean;
  timeInHigh: number;
  timeInDangerous: number;
  peakLevel: number;
  avgLevel: number;
}

function heatStateFromLevel(level: number, config: HeatConfig): HeatState {
  if (level >= config.thresholds.t3) return 'dangerous';
  if (level >= config.thresholds.t2) return 'high';
  if (level >= config.thresholds.t1) return 'rising';
  return 'calm';
}

const HEAT_ORDER: Record<HeatState, number> = {
  calm: 0,
  rising: 1,
  high: 2,
  dangerous: 3,
};

export class HeatEngine {
  private config: HeatConfig;
  private smoothedLevel: number = 0;
  private currentState: HeatState = 'calm';
  private pendingState: HeatState | null = null;
  private pendingStateDuration: number = 0;
  private timeInHigh: number = 0;
  private timeInDangerous: number = 0;
  private peakLevel: number = 0;
  private totalLevel: number = 0;
  private readingCount: number = 0;
  private continuousHighSeconds: number = 0;
  private breakTriggeredThisCycle: boolean = false;
  private breakTriggered: boolean = false;

  constructor(config: Partial<HeatConfig> = {}) {
    this.config = { ...DEFAULT_HEAT_CONFIG, ...config };
  }

  reset(): void {
    this.smoothedLevel = 0;
    this.currentState = 'calm';
    this.pendingState = null;
    this.pendingStateDuration = 0;
    this.timeInHigh = 0;
    this.timeInDangerous = 0;
    this.peakLevel = 0;
    this.totalLevel = 0;
    this.readingCount = 0;
    this.continuousHighSeconds = 0;
    this.breakTriggeredThisCycle = false;
    this.breakTriggered = false;
  }

  tick(rawLevel: number, deltaSeconds: number = 1): HeatSnapshot {
    if (this.readingCount === 0) {
      this.smoothedLevel = rawLevel;
    } else {
      this.smoothedLevel =
        this.config.emaAlpha * rawLevel +
        (1 - this.config.emaAlpha) * this.smoothedLevel;
    }

    this.readingCount++;
    this.totalLevel += rawLevel;

    if (rawLevel > this.peakLevel) {
      this.peakLevel = rawLevel;
    }

    const targetState = heatStateFromLevel(this.smoothedLevel, this.config);
    this.breakTriggeredThisCycle = false;

    if (targetState !== this.currentState) {
      const isEscalating = HEAT_ORDER[targetState] > HEAT_ORDER[this.currentState];
      const sustainNeeded = isEscalating
        ? this.config.sustainUpSeconds
        : this.config.sustainDownSeconds;

      if (this.pendingState === targetState) {
        this.pendingStateDuration += deltaSeconds;
        if (this.pendingStateDuration >= sustainNeeded) {
          this.currentState = targetState;
          this.pendingState = null;
          this.pendingStateDuration = 0;
        }
      } else {
        this.pendingState = targetState;
        this.pendingStateDuration = deltaSeconds;
      }
    } else {
      this.pendingState = null;
      this.pendingStateDuration = 0;
    }

    if (this.currentState === 'high') {
      this.timeInHigh += deltaSeconds;
      this.continuousHighSeconds += deltaSeconds;
    } else if (this.currentState === 'dangerous') {
      this.timeInDangerous += deltaSeconds;
      this.continuousHighSeconds += deltaSeconds;
    } else {
      this.continuousHighSeconds = 0;
    }

    if (this.currentState === 'dangerous' && !this.breakTriggered) {
      this.breakTriggeredThisCycle = true;
      this.breakTriggered = true;
    } else if (
      this.continuousHighSeconds >= this.config.breakTriggerHighSeconds &&
      !this.breakTriggered
    ) {
      this.breakTriggeredThisCycle = true;
      this.breakTriggered = true;
    }

    return this.getSnapshot();
  }

  acknowledgeBreak(): void {
    this.breakTriggered = false;
    this.continuousHighSeconds = 0;
  }

  getSnapshot(): HeatSnapshot {
    return {
      heatState: this.currentState,
      smoothedLevel: Math.round(this.smoothedLevel * 10) / 10,
      breakTriggered: this.breakTriggeredThisCycle,
      timeInHigh: this.timeInHigh,
      timeInDangerous: this.timeInDangerous,
      peakLevel: this.peakLevel,
      avgLevel:
        this.readingCount > 0
          ? Math.round(this.totalLevel / this.readingCount)
          : 0,
    };
  }

  getCurrentState(): HeatState {
    return this.currentState;
  }
}
