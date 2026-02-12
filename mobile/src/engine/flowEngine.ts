import { t } from '../i18n';
import { loadQuestionBank, loadFlows, Question, Flow } from './contentLoader';

export type FlowAction = 'next' | 'suggest_break' | 'complete';

export interface ResolvedQuestion {
  id: string;
  text: string;
  type: Question['type'];
  options?: string[];
  min?: number;
  max?: number;
  required: boolean;
  category: string;
}

export interface FlowProgress {
  current: number;
  total: number;
  percentage: number;
}

export interface SessionSummary {
  flowId: string;
  answers: Record<string, string>;
  questionTexts: Record<string, string>;
  completedAt: string;
}

export interface FlowRunner {
  getCurrentQuestion: () => ResolvedQuestion | null;
  submitAnswer: (answer: string) => FlowAction;
  getProgress: () => FlowProgress;
  goBack: () => void;
  getAnswers: () => Record<string, string>;
  getSummary: () => SessionSummary;
}

function resolveOptions(optionsKey: string): string[] {
  const resolved = t(optionsKey);
  if (Array.isArray(resolved)) {
    return resolved;
  }
  if (typeof resolved === 'string' && resolved !== optionsKey) {
    return [resolved];
  }
  return [];
}

function resolveQuestion(question: Question): ResolvedQuestion {
  const resolved: ResolvedQuestion = {
    id: question.id,
    text: t(question.text_key),
    type: question.type,
    required: question.required,
    category: question.category,
  };

  if (question.options_key) {
    resolved.options = resolveOptions(question.options_key);
  }

  if (question.min !== undefined) {
    resolved.min = question.min;
  }

  if (question.max !== undefined) {
    resolved.max = question.max;
  }

  return resolved;
}

function evaluateBranchCondition(condition: string, value: string): boolean {
  const numValue = parseFloat(value);
  if (isNaN(numValue)) return false;

  if (condition.includes('>=')) {
    const threshold = parseFloat(condition.split('>=')[1].trim());
    return numValue >= threshold;
  }
  if (condition.includes('<=')) {
    const threshold = parseFloat(condition.split('<=')[1].trim());
    return numValue <= threshold;
  }
  if (condition.includes('>')) {
    const threshold = parseFloat(condition.split('>')[1].trim());
    return numValue > threshold;
  }
  if (condition.includes('<')) {
    const threshold = parseFloat(condition.split('<')[1].trim());
    return numValue < threshold;
  }
  if (condition.includes('==')) {
    const threshold = parseFloat(condition.split('==')[1].trim());
    return numValue === threshold;
  }

  return false;
}

export function createFlowRunner(flowId: string): FlowRunner {
  const questionBank = loadQuestionBank();
  const flowsConfig = loadFlows();

  const flow: Flow | undefined = flowsConfig.flows[flowId];
  if (!flow) {
    throw new Error(`Flow not found: ${flowId}`);
  }

  const questionsMap = new Map<string, Question>();
  for (const q of questionBank.questions) {
    questionsMap.set(q.id, q);
  }

  const orderedQuestions: Question[] = [];
  for (const stepId of flow.steps) {
    const question = questionsMap.get(stepId);
    if (question) {
      orderedQuestions.push(question);
    }
  }

  let currentIndex = 0;
  const answers: Record<string, string> = {};

  const getCurrentQuestion = (): ResolvedQuestion | null => {
    if (currentIndex < 0 || currentIndex >= orderedQuestions.length) {
      return null;
    }
    return resolveQuestion(orderedQuestions[currentIndex]);
  };

  const submitAnswer = (answer: string): FlowAction => {
    const question = orderedQuestions[currentIndex];
    if (!question) return 'complete';

    if (question.required && (!answer || answer.trim() === '')) {
      return 'next';
    }

    answers[question.id] = answer;

    if (flow.branching && flow.branching[question.id]) {
      const rule = flow.branching[question.id];
      if (evaluateBranchCondition(rule.condition, answer)) {
        if (rule.action === 'suggest_break') {
          currentIndex++;
          return currentIndex >= orderedQuestions.length ? 'complete' : 'suggest_break';
        }
      }
    }

    currentIndex++;
    return currentIndex >= orderedQuestions.length ? 'complete' : 'next';
  };

  const getProgress = (): FlowProgress => {
    const total = orderedQuestions.length;
    const current = Math.min(currentIndex + 1, total);
    return {
      current,
      total,
      percentage: total > 0 ? Math.round((current / total) * 100) : 0,
    };
  };

  const goBack = (): void => {
    if (currentIndex > 0) {
      currentIndex--;
    }
  };

  const getAnswers = (): Record<string, string> => {
    return { ...answers };
  };

  const getSummary = (): SessionSummary => {
    const questionTexts: Record<string, string> = {};
    for (const q of orderedQuestions) {
      questionTexts[q.id] = t(q.text_key);
    }

    return {
      flowId,
      answers: { ...answers },
      questionTexts,
      completedAt: new Date().toISOString(),
    };
  };

  return {
    getCurrentQuestion,
    submitAnswer,
    getProgress,
    goBack,
    getAnswers,
    getSummary,
  };
}
