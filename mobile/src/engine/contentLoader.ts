import questionBankData from '../content/question_bank.json';
import flowsData from '../content/flows.json';
import scoringRulesData from '../content/scoring_rules.json';
import repairTasksData from '../content/repair_tasks.json';
import appConfigData from '../content/app_config.json';

export interface Question {
  id: string;
  text_key: string;
  type: 'text' | 'single_select' | 'scale' | 'yesno';
  options_key?: string;
  min?: number;
  max?: number;
  required: boolean;
  category: string;
}

export interface QuestionBank {
  version: string;
  questions: Question[];
}

export interface BranchingRule {
  condition: string;
  action: string;
}

export interface Flow {
  id: string;
  name_key: string;
  steps: string[];
  branching?: Record<string, BranchingRule>;
}

export interface FlowsConfig {
  version: string;
  flows: Record<string, Flow>;
}

export interface EscalationLevel {
  db_range: number[];
  color: string;
  label_key: string;
}

export interface ScoringRules {
  version: string;
  escalation_levels: Record<string, EscalationLevel>;
  auto_break_threshold: number;
  auto_break_duration_seconds: number;
  intensity_weights: {
    decibel: number;
    self_reported: number;
  };
}

export interface RepairTask {
  id: string;
  title_key: string;
  desc_key: string;
  duration_minutes: number;
  premium: boolean;
}

export interface RepairTasks {
  version: string;
  daily: RepairTask[];
  weekly: RepairTask[];
  monthly: RepairTask[];
}

export interface AppConfig {
  version: string;
  session: {
    max_duration_minutes: number;
    decibel_sample_interval_ms: number;
    break_duration_seconds: number;
    min_questions: number;
  };
  free_tier: {
    sessions_per_month: number;
    report_type: string;
    history_days: number;
  };
  premium_tier: {
    sessions_per_month: number;
    report_type: string;
    history_days: number;
  };
}

const defaultQuestionBank: QuestionBank = {
  version: '1.0.0',
  questions: [],
};

const defaultFlows: FlowsConfig = {
  version: '1.0.0',
  flows: {},
};

const defaultScoringRules: ScoringRules = {
  version: '1.0.0',
  escalation_levels: {
    calm: { db_range: [0, 40], color: 'success', label_key: 'conflict.quiet' },
    normal: { db_range: [40, 65], color: 'warning', label_key: 'conflict.normal' },
    elevated: { db_range: [65, 80], color: 'danger', label_key: 'conflict.loud' },
    dangerous: { db_range: [80, 120], color: 'danger', label_key: 'conflict.dangerous' },
  },
  auto_break_threshold: 80,
  auto_break_duration_seconds: 10,
  intensity_weights: { decibel: 0.4, self_reported: 0.6 },
};

const defaultRepairTasks: RepairTasks = {
  version: '1.0.0',
  daily: [],
  weekly: [],
  monthly: [],
};

const defaultAppConfig: AppConfig = {
  version: '1.0.0',
  session: {
    max_duration_minutes: 30,
    decibel_sample_interval_ms: 500,
    break_duration_seconds: 60,
    min_questions: 4,
  },
  free_tier: { sessions_per_month: 5, report_type: 'basic', history_days: 7 },
  premium_tier: { sessions_per_month: -1, report_type: 'full', history_days: -1 },
};

function validateHasField(data: any, field: string): boolean {
  return data != null && typeof data === 'object' && field in data;
}

export function loadQuestionBank(): QuestionBank {
  try {
    if (!validateHasField(questionBankData, 'questions') || !Array.isArray(questionBankData.questions)) {
      return defaultQuestionBank;
    }
    return questionBankData as QuestionBank;
  } catch {
    return defaultQuestionBank;
  }
}

export function loadFlows(): FlowsConfig {
  try {
    if (!validateHasField(flowsData, 'flows') || typeof flowsData.flows !== 'object') {
      return defaultFlows;
    }
    return flowsData as FlowsConfig;
  } catch {
    return defaultFlows;
  }
}

export function loadScoringRules(): ScoringRules {
  try {
    if (
      !validateHasField(scoringRulesData, 'escalation_levels') ||
      !validateHasField(scoringRulesData, 'auto_break_threshold')
    ) {
      return defaultScoringRules;
    }
    return scoringRulesData as ScoringRules;
  } catch {
    return defaultScoringRules;
  }
}

export function loadRepairTasks(): RepairTasks {
  try {
    if (
      !validateHasField(repairTasksData, 'daily') ||
      !validateHasField(repairTasksData, 'weekly') ||
      !validateHasField(repairTasksData, 'monthly')
    ) {
      return defaultRepairTasks;
    }
    return repairTasksData as RepairTasks;
  } catch {
    return defaultRepairTasks;
  }
}

export function loadAppConfig(): AppConfig {
  try {
    if (!validateHasField(appConfigData, 'session') || !validateHasField(appConfigData, 'free_tier')) {
      return defaultAppConfig;
    }
    return appConfigData as AppConfig;
  } catch {
    return defaultAppConfig;
  }
}
