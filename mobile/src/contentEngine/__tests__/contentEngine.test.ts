import {
  QuestionBankSchema,
  FlowsSchema,
  ScoringRulesSchema,
  RepairTasksSchema,
  AiReportSchemaSchema,
  AppConfigSchema,
  type ContentBundle,
  type FlowDefType,
  type Question,
} from '../schemas';
import { DEFAULT_BUNDLE } from '../defaults';

function getQuestion(bundle: ContentBundle, questionId: string): Question | null {
  return bundle.questionBank.questions.find((q) => q.questionId === questionId) ?? null;
}

function getFlow(bundle: ContentBundle, flowId: string): FlowDefType | null {
  return bundle.flows.flows.find((f) => f.flowId === flowId) ?? null;
}

function getFlowStep(flow: FlowDefType, stepId: string) {
  return flow.steps.find((s) => s.stepId === stepId) ?? null;
}

function getNextStep(flow: FlowDefType, stepId: string, answerValue: any): string | null {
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
    if (when.any === true) return branch.goTo;
  }
  return null;
}

function validateAnswer(
  question: Question,
  value: any,
  maxLength?: number
): { valid: boolean; error?: string } {
  const v = question.validation;
  const required = v?.required !== false;
  const limit = maxLength ?? v?.maxLength ?? 280;
  if (required && (value == null || value === '')) return { valid: false, error: 'required' };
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

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  PASS: ${message}`);
    passed++;
  } else {
    console.error(`  FAIL: ${message}`);
    failed++;
  }
}

function assertEqual<T>(actual: T, expected: T, message: string) {
  assert(actual === expected, `${message} (expected=${expected}, got=${actual})`);
}

console.log('\n=== Content Engine Unit Tests ===\n');

console.log('--- Zod Schema Validation ---');

const qbResult = QuestionBankSchema.safeParse(DEFAULT_BUNDLE.questionBank);
assert(qbResult.success, 'QuestionBank default validates');

const flowsResult = FlowsSchema.safeParse(DEFAULT_BUNDLE.flows);
assert(flowsResult.success, 'Flows default validates');

const scoringResult = ScoringRulesSchema.safeParse(DEFAULT_BUNDLE.scoringRules);
assert(scoringResult.success, 'ScoringRules default validates');

const repairResult = RepairTasksSchema.safeParse(DEFAULT_BUNDLE.repairTasks);
assert(repairResult.success, 'RepairTasks default validates');

const aiResult = AiReportSchemaSchema.safeParse(DEFAULT_BUNDLE.aiReportSchema);
assert(aiResult.success, 'AiReportSchema default validates');

const appResult = AppConfigSchema.safeParse(DEFAULT_BUNDLE.appConfig);
assert(appResult.success, 'AppConfig default validates');

const invalidQb = QuestionBankSchema.safeParse({ questions: [{ questionId: 123 }] });
assert(!invalidQb.success, 'Invalid QuestionBank rejected');

const invalidFlows = FlowsSchema.safeParse({ flows: 'not_an_array' });
assert(!invalidFlows.success, 'Invalid Flows rejected');

const emptyQb = QuestionBankSchema.safeParse({ questions: [] });
assert(emptyQb.success, 'Empty questions array is valid');

const numericEqFlow = FlowsSchema.safeParse({
  flows: [{
    flowId: 'test',
    startStepId: 's1',
    steps: [{ stepId: 's1', questionId: 'q1', next: [{ when: { eq: 5 }, goTo: 'end' }] }],
  }],
});
assert(numericEqFlow.success, 'Numeric eq in BranchCondition validates');

const stringEqFlow = FlowsSchema.safeParse({
  flows: [{
    flowId: 'test',
    startStepId: 's1',
    steps: [{ stepId: 's1', questionId: 'q1', next: [{ when: { eq: 'angry' }, goTo: 'end' }] }],
  }],
});
assert(stringEqFlow.success, 'String eq in BranchCondition validates');

console.log('\n--- Helper Functions ---');

const q1 = getQuestion(DEFAULT_BUNDLE, 'emotion_now');
assert(q1 !== null, 'getQuestion finds emotion_now');
assertEqual(q1?.questionId, 'emotion_now', 'getQuestion returns correct questionId');
assertEqual(q1?.type, 'single', 'emotion_now is single type');
assert((q1?.text.en.length ?? 0) > 0, 'emotion_now has English text');
assert((q1?.text.he.length ?? 0) > 0, 'emotion_now has Hebrew text');

const qTrigger = getQuestion(DEFAULT_BUNDLE, 'trigger_point');
assert(qTrigger !== null, 'getQuestion finds trigger_point');
assertEqual(qTrigger?.type, 'text', 'trigger_point is text type');

const qHeat = getQuestion(DEFAULT_BUNDLE, 'heat_scale');
assert(qHeat !== null, 'getQuestion finds heat_scale');
assertEqual(qHeat?.type, 'scale', 'heat_scale is scale type');
assertEqual(qHeat?.validation?.scale?.min, 1, 'heat_scale min is 1');
assertEqual(qHeat?.validation?.scale?.max, 5, 'heat_scale max is 5');

const qNeed = getQuestion(DEFAULT_BUNDLE, 'need_underneath');
assert(qNeed !== null, 'getQuestion finds need_underneath');
assertEqual(qNeed?.type, 'text', 'need_underneath is text type');

const qMissing = getQuestion(DEFAULT_BUNDLE, 'nonexistent');
assert(qMissing === null, 'getQuestion returns null for missing question');

const flow = getFlow(DEFAULT_BUNDLE, 'live_conflict_v1');
assert(flow !== null, 'getFlow finds live_conflict_v1');
assertEqual(flow?.startStepId, 's1', 'Flow starts at s1');
assertEqual(flow?.steps.length, 4, 'Flow has 4 steps');

const flowMissing = getFlow(DEFAULT_BUNDLE, 'nonexistent');
assert(flowMissing === null, 'getFlow returns null for missing flow');

const step1 = getFlowStep(flow!, 's1');
assert(step1 !== null, 'getFlowStep finds s1');
assertEqual(step1?.questionId, 'emotion_now', 's1 maps to emotion_now question');

const step2 = getFlowStep(flow!, 's2');
assert(step2 !== null, 'getFlowStep finds s2');
assertEqual(step2?.questionId, 'heat_scale', 's2 maps to heat_scale question');

const stepMissing = getFlowStep(flow!, 'nonexistent');
assert(stepMissing === null, 'getFlowStep returns null for missing step');

console.log('\n--- Flow Branching (getNextStep) ---');

assertEqual(getNextStep(flow!, 's1', 'angry'), 's2', 's1 always goes to s2 (any)');
assertEqual(getNextStep(flow!, 's1', 'calm'), 's2', 's1 calm goes to s2 (any)');

assertEqual(getNextStep(flow!, 's2', 5), 'break_trigger', 'heat_scale 5 triggers break');
assertEqual(getNextStep(flow!, 's2', 3), 's3', 'heat_scale 3 goes to s3');
assertEqual(getNextStep(flow!, 's2', 1), 's3', 'heat_scale 1 goes to s3');

assertEqual(getNextStep(flow!, 's2', '5'), 'break_trigger', 'heat_scale "5" (string) also triggers break via coercion');

assertEqual(getNextStep(flow!, 's3', 'anything'), 's4', 's3 always goes to s4');
assertEqual(getNextStep(flow!, 's4', 'any text'), 'end', 's4 always goes to end');

assertEqual(getNextStep(flow!, 'nonexistent', 'value'), null, 'Missing step returns null');

console.log('\n--- Answer Validation ---');

const emotionQ = getQuestion(DEFAULT_BUNDLE, 'emotion_now')!;
assert(validateAnswer(emotionQ, 'calm').valid, 'Valid single choice passes');
assert(validateAnswer(emotionQ, 'angry').valid, 'Angry is valid choice');
assert(validateAnswer(emotionQ, 'hurt').valid, 'Hurt is valid choice');
assert(!validateAnswer(emotionQ, 'invalid_choice').valid, 'Invalid single choice fails');
assertEqual(validateAnswer(emotionQ, 'invalid_choice').error, 'invalid_choice', 'Error is invalid_choice');
assert(!validateAnswer(emotionQ, '').valid, 'Empty required answer fails');
assertEqual(validateAnswer(emotionQ, '').error, 'required', 'Error is required');
assert(!validateAnswer(emotionQ, null).valid, 'Null required answer fails');

const triggerQ = getQuestion(DEFAULT_BUNDLE, 'trigger_point')!;
assert(validateAnswer(triggerQ, 'Partner raised voice').valid, 'Valid text answer passes');
assert(!validateAnswer(triggerQ, 'ab').valid, 'Text below minLength fails');
assertEqual(validateAnswer(triggerQ, 'ab').error, 'too_short', 'Error is too_short');
assert(!validateAnswer(triggerQ, 'a'.repeat(300)).valid, 'Text exceeding maxLength fails');
assertEqual(validateAnswer(triggerQ, 'a'.repeat(300)).error, 'too_long', 'Error is too_long');
assert(!validateAnswer(triggerQ, 123).valid, 'Non-string text answer fails');
assertEqual(validateAnswer(triggerQ, 123).error, 'invalid_type', 'Error is invalid_type');

const heatQ = getQuestion(DEFAULT_BUNDLE, 'heat_scale')!;
assert(validateAnswer(heatQ, 3).valid, 'Scale value 3 is valid');
assert(validateAnswer(heatQ, 1).valid, 'Scale min value is valid');
assert(validateAnswer(heatQ, 5).valid, 'Scale max value is valid');
assert(!validateAnswer(heatQ, 0).valid, 'Scale below min fails');
assertEqual(validateAnswer(heatQ, 0).error, 'out_of_range', 'Error is out_of_range');
assert(!validateAnswer(heatQ, 6).valid, 'Scale above max fails');
assert(!validateAnswer(heatQ, 'three').valid, 'Non-number scale value fails');
assertEqual(validateAnswer(heatQ, 'three').error, 'invalid_type', 'Error is invalid_type');

const needQ = getQuestion(DEFAULT_BUNDLE, 'need_underneath')!;
assert(validateAnswer(needQ, 'Being heard').valid, 'Valid need answer passes');
assert(!validateAnswer(needQ, 'a'.repeat(210)).valid, 'Need exceeding 200 maxLength fails');
assert(validateAnswer(needQ, 'short', 10).valid, 'Custom maxLength overrides default');

console.log('\n--- Bilingual Text in Defaults ---');

for (const q of DEFAULT_BUNDLE.questionBank.questions) {
  assert(q.text.en.length > 0, `Question ${q.questionId} has English text`);
  assert(q.text.he.length > 0, `Question ${q.questionId} has Hebrew text`);
  if (q.choices) {
    for (const c of q.choices) {
      assert(c.label.en.length > 0, `Choice ${c.value} in ${q.questionId} has English label`);
      assert(c.label.he.length > 0, `Choice ${c.value} in ${q.questionId} has Hebrew label`);
    }
  }
}

for (const task of DEFAULT_BUNDLE.repairTasks.tasks) {
  assert(task.title.en.length > 0, `Repair task ${task.taskId} has English title`);
  assert(task.title.he.length > 0, `Repair task ${task.taskId} has Hebrew title`);
  assert(task.description.en.length > 0, `Repair task ${task.taskId} has English description`);
  assert(task.description.he.length > 0, `Repair task ${task.taskId} has Hebrew description`);
}

console.log('\n--- Production Content Integrity ---');

assertEqual(DEFAULT_BUNDLE.questionBank.questions.length, 4, 'Question bank has 4 questions');
assertEqual(DEFAULT_BUNDLE.flows.flows.length, 1, 'Flows has 1 flow');
assertEqual(DEFAULT_BUNDLE.flows.flows[0].steps.length, 4, 'Flow has 4 steps');
assertEqual(DEFAULT_BUNDLE.repairTasks.tasks.length, 2, 'Repair tasks has 2 tasks');
assertEqual(DEFAULT_BUNDLE.aiReportSchema.requiredKeys.length, 8, 'AI report schema has 8 required keys');
assertEqual(DEFAULT_BUNDLE.appConfig.defaults.flowId, 'live_conflict_v1', 'Default flow is live_conflict_v1');
assertEqual(DEFAULT_BUNDLE.appConfig.limits.maxAnswerLength, 280, 'Max answer length is 280');
assertEqual(DEFAULT_BUNDLE.scoringRules.rules.autoBreak.highSustainedSeconds, 8, 'High sustained seconds is 8');

console.log('\n=== Results ===');
console.log(`Passed: ${passed}, Failed: ${failed}`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('All tests passed!');
}
