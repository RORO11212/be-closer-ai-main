import { loadScoringRules, ScoringRules } from './contentLoader';

export interface EscalationResult {
  level: string;
  color: string;
  labelKey: string;
}

export interface PatternAnalysis {
  averageDb: number;
  peakDb: number;
  sustainedHigh: boolean;
  trend: 'rising' | 'falling' | 'stable';
}

let cachedRules: ScoringRules | null = null;

function getRules(): ScoringRules {
  if (!cachedRules) {
    cachedRules = loadScoringRules();
  }
  return cachedRules;
}

export function getEscalationLevel(db: number): EscalationResult {
  const rules = getRules();
  const levels = rules.escalation_levels;

  for (const [levelName, levelConfig] of Object.entries(levels)) {
    const [min, max] = levelConfig.db_range;
    if (db >= min && db < max) {
      return {
        level: levelName,
        color: levelConfig.color,
        labelKey: levelConfig.label_key,
      };
    }
  }

  if (db >= 80) {
    return {
      level: 'dangerous',
      color: levels.dangerous?.color ?? 'danger',
      labelKey: levels.dangerous?.label_key ?? 'conflict.dangerous',
    };
  }

  return {
    level: 'calm',
    color: levels.calm?.color ?? 'success',
    labelKey: levels.calm?.label_key ?? 'conflict.quiet',
  };
}

export function analyzePattern(
  readings: number[],
  windowSeconds: number,
): PatternAnalysis {
  if (readings.length === 0) {
    return {
      averageDb: 0,
      peakDb: 0,
      sustainedHigh: false,
      trend: 'stable',
    };
  }

  const rules = getRules();
  const sampleIntervalMs = 500;
  const samplesInWindow = Math.floor((windowSeconds * 1000) / sampleIntervalMs);
  const windowReadings = readings.slice(-samplesInWindow);

  const averageDb =
    windowReadings.reduce((sum, r) => sum + r, 0) / windowReadings.length;
  const peakDb = Math.max(...windowReadings);

  const threshold = rules.auto_break_threshold;
  const highCount = windowReadings.filter((r) => r >= threshold).length;
  const sustainedHigh = highCount >= windowReadings.length * 0.5;

  let trend: 'rising' | 'falling' | 'stable' = 'stable';
  if (windowReadings.length >= 4) {
    const half = Math.floor(windowReadings.length / 2);
    const firstHalf = windowReadings.slice(0, half);
    const secondHalf = windowReadings.slice(half);
    const firstAvg = firstHalf.reduce((s, r) => s + r, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((s, r) => s + r, 0) / secondHalf.length;
    const diff = secondAvg - firstAvg;

    if (diff > 5) {
      trend = 'rising';
    } else if (diff < -5) {
      trend = 'falling';
    }
  }

  return {
    averageDb: Math.round(averageDb * 10) / 10,
    peakDb,
    sustainedHigh,
    trend,
  };
}

export function shouldTriggerBreak(readings: number[]): boolean {
  if (readings.length === 0) return false;

  const rules = getRules();
  const threshold = rules.auto_break_threshold;

  const recentReadings = readings.slice(-10);
  const highCount = recentReadings.filter((r) => r >= threshold).length;

  if (highCount >= recentReadings.length * 0.6) {
    return true;
  }

  const latest = readings[readings.length - 1];
  if (latest >= threshold + 20) {
    return true;
  }

  return false;
}
