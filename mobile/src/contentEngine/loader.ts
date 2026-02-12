import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { COLLECTIONS } from '../firestore/schema';
import {
  CONFIG_DOC_IDS,
  SCHEMA_MAP,
  type ConfigDocId,
  type ContentBundle,
  type QuestionBank,
  type Flows,
  type ScoringRules,
  type RepairTasks,
  type AiReportSchema,
  type AppConfig,
  type SessionSetupConfig,
  type HeatQuestionsConfig,
  type Question,
  type FlowDefType,
  type FlowStepType,
} from './schemas';
import { getCachedConfig, setCachedConfig, clearContentCache } from './cache';
import { DEFAULT_BUNDLE } from './defaults';

export type LoadStatus = 'loaded' | 'cached_fallback' | 'default_fallback' | 'error';

export interface LoadResult {
  bundle: ContentBundle;
  status: LoadStatus;
  errors: string[];
}

async function fetchAndValidateConfig<T>(
  docId: ConfigDocId
): Promise<{ data: T; version: number } | null> {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.contentConfigs, docId));
    if (!snap.exists()) return null;

    const raw = snap.data();
    const version: number = typeof raw.version === 'number' ? raw.version : 0;
    const json = raw.json ?? raw;

    const schema = SCHEMA_MAP[docId];
    const parsed = schema.safeParse(json);
    if (!parsed.success) return null;

    return { data: parsed.data as T, version };
  } catch {
    return null;
  }
}

async function loadSingleConfig<T>(
  docId: ConfigDocId,
  defaultValue: T
): Promise<{ data: T; version: number; source: 'firestore' | 'cache' | 'default' }> {
  const remote = await fetchAndValidateConfig<T>(docId);
  if (remote) {
    await setCachedConfig(docId, remote.data, remote.version);
    return { data: remote.data, version: remote.version, source: 'firestore' };
  }

  const cached = await getCachedConfig<T>(docId);
  if (cached) {
    return { data: cached.data, version: cached.version, source: 'cache' };
  }

  return { data: defaultValue, version: 0, source: 'default' };
}

export async function loadContentBundle(): Promise<LoadResult> {
  const errors: string[] = [];
  const versionMap: Record<string, number> = {};
  let hasRemote = false;
  let hasCacheFallback = false;
  let hasDefaultFallback = false;

  const [qbResult, flowsResult, scoringResult, repairResult, aiResult, appResult, setupResult, heatQResult] =
    await Promise.all([
      loadSingleConfig<QuestionBank>('question_bank', DEFAULT_BUNDLE.questionBank),
      loadSingleConfig<Flows>('flows', DEFAULT_BUNDLE.flows),
      loadSingleConfig<ScoringRules>('scoring_rules', DEFAULT_BUNDLE.scoringRules),
      loadSingleConfig<RepairTasks>('repair_tasks', DEFAULT_BUNDLE.repairTasks),
      loadSingleConfig<AiReportSchema>('ai_report_schema', DEFAULT_BUNDLE.aiReportSchema),
      loadSingleConfig<AppConfig>('app_config', DEFAULT_BUNDLE.appConfig),
      loadSingleConfig<SessionSetupConfig>('session_setup', DEFAULT_BUNDLE.sessionSetup),
      loadSingleConfig<HeatQuestionsConfig>('heat_questions', DEFAULT_BUNDLE.heatQuestions),
    ]);

  const results = [
    { id: 'question_bank', r: qbResult },
    { id: 'flows', r: flowsResult },
    { id: 'scoring_rules', r: scoringResult },
    { id: 'repair_tasks', r: repairResult },
    { id: 'ai_report_schema', r: aiResult },
    { id: 'app_config', r: appResult },
    { id: 'session_setup', r: setupResult },
    { id: 'heat_questions', r: heatQResult },
  ];

  for (const { id, r } of results) {
    versionMap[id] = r.version;
    if (r.source === 'firestore') hasRemote = true;
    else if (r.source === 'cache') hasCacheFallback = true;
    else {
      hasDefaultFallback = true;
      errors.push(`${id}: using built-in default`);
    }
  }

  const bundle: ContentBundle = {
    questionBank: qbResult.data,
    flows: flowsResult.data,
    scoringRules: scoringResult.data,
    repairTasks: repairResult.data,
    aiReportSchema: aiResult.data,
    appConfig: appResult.data,
    sessionSetup: setupResult.data,
    heatQuestions: heatQResult.data,
    versionMap,
  };

  let status: LoadStatus;
  if (hasDefaultFallback) status = 'default_fallback';
  else if (hasCacheFallback) status = 'cached_fallback';
  else status = 'loaded';

  return { bundle, status, errors };
}

export async function forceRefreshContent(): Promise<LoadResult> {
  await clearContentCache();
  return loadContentBundle();
}

export function getQuestion(bundle: ContentBundle, questionId: string): Question | null {
  return bundle.questionBank.questions.find((q) => q.questionId === questionId) ?? null;
}

export function getFlow(bundle: ContentBundle, flowId: string): FlowDefType | null {
  return bundle.flows.flows.find((f) => f.flowId === flowId) ?? null;
}

export function getFlowStep(flow: FlowDefType, stepId: string): FlowStepType | null {
  return flow.steps.find((s) => s.stepId === stepId) ?? null;
}

export function validateAnswer(
  question: Question,
  value: any,
  maxLength?: number
): { valid: boolean; error?: string } {
  const v = question.validation;
  const required = v?.required !== false;
  const limit = maxLength ?? v?.maxLength ?? 280;

  if (required && (value == null || value === '')) {
    return { valid: false, error: 'required' };
  }

  if (question.type === 'text') {
    if (typeof value !== 'string') return { valid: false, error: 'invalid_type' };
    if (value.length > limit) return { valid: false, error: 'too_long' };
    const minLen = v?.minLength ?? 0;
    if (value.length < minLen) return { valid: false, error: 'too_short' };
  }

  if (question.type === 'single') {
    if (!question.choices) return { valid: true };
    const valid = question.choices.some((c) => c.value === value);
    if (!valid) return { valid: false, error: 'invalid_choice' };
  }

  if (question.type === 'multi') {
    if (!Array.isArray(value)) return { valid: false, error: 'invalid_type' };
    if (!question.choices) return { valid: true };
    const validValues = new Set(question.choices.map((c) => c.value));
    for (const v of value) {
      if (!validValues.has(v)) return { valid: false, error: 'invalid_choice' };
    }
  }

  if (question.type === 'scale') {
    if (typeof value !== 'number') return { valid: false, error: 'invalid_type' };
    const scale = v?.scale;
    if (scale) {
      if (value < scale.min || value > scale.max) return { valid: false, error: 'out_of_range' };
    }
  }

  return { valid: true };
}

export function getNextStep(
  flow: FlowDefType,
  stepId: string,
  answerValue: any
): string | null {
  const step = getFlowStep(flow, stepId);
  if (!step) return null;

  for (const branch of step.next) {
    const { when } = branch;

    if (when.eq != null) {
      if (answerValue === when.eq) return branch.goTo;
      if (String(answerValue) === String(when.eq)) return branch.goTo;
      continue;
    }

    if (when.includes != null) {
      if (Array.isArray(answerValue) && answerValue.includes(when.includes)) return branch.goTo;
      if (typeof answerValue === 'string' && answerValue.includes(when.includes)) return branch.goTo;
      continue;
    }

    if (when.any === true) {
      return branch.goTo;
    }
  }

  return null;
}
