import { z } from 'zod';

export const BilingualTextSchema = z.object({
  he: z.string(),
  en: z.string(),
});

export type BilingualText = z.infer<typeof BilingualTextSchema>;

const ChoiceSchema = z.object({
  value: z.string(),
  label: BilingualTextSchema,
});

const ScaleValidation = z.object({
  min: z.number(),
  max: z.number(),
  step: z.number().optional().default(1),
});

const QuestionValidation = z.object({
  required: z.boolean().optional().default(true),
  minLength: z.number().optional().default(0),
  maxLength: z.number().optional().default(280),
  scale: ScaleValidation.optional(),
});

export const QuestionSchema = z.object({
  questionId: z.string(),
  type: z.enum(['text', 'single', 'multi', 'scale']),
  text: BilingualTextSchema,
  helperText: BilingualTextSchema.optional(),
  choices: z.array(ChoiceSchema).optional(),
  validation: QuestionValidation.optional(),
});

export type Question = z.infer<typeof QuestionSchema>;

export const QuestionBankSchema = z.object({
  questions: z.array(QuestionSchema),
});

export type QuestionBank = z.infer<typeof QuestionBankSchema>;

const BranchCondition = z.object({
  eq: z.union([z.string(), z.number()]).optional(),
  includes: z.string().optional(),
  any: z.boolean().optional(),
});

const BranchRule = z.object({
  when: BranchCondition,
  goTo: z.string(),
});

const FlowStep = z.object({
  stepId: z.string(),
  questionId: z.string(),
  next: z.array(BranchRule),
});

export type FlowStepType = z.infer<typeof FlowStep>;

const FlowDef = z.object({
  flowId: z.string(),
  startStepId: z.string(),
  steps: z.array(FlowStep),
});

export type FlowDefType = z.infer<typeof FlowDef>;

export const FlowsSchema = z.object({
  flows: z.array(FlowDef),
});

export type Flows = z.infer<typeof FlowsSchema>;

const AutoBreakRules = z.object({
  heatStateTriggers: z.array(z.string()),
  highSustainedSeconds: z.number(),
});

export const ScoringRulesSchema = z.object({
  rules: z.object({
    autoBreak: AutoBreakRules,
  }),
});

export type ScoringRules = z.infer<typeof ScoringRulesSchema>;

const RepairTask = z.object({
  taskId: z.string(),
  title: BilingualTextSchema,
  description: BilingualTextSchema,
  durationMinutes: z.number(),
  tags: z.array(z.string()).optional().default([]),
});

export const RepairTasksSchema = z.object({
  tasks: z.array(RepairTask),
});

export type RepairTasks = z.infer<typeof RepairTasksSchema>;

export const AiReportSchemaSchema = z.object({
  requiredKeys: z.array(z.string()),
});

export type AiReportSchema = z.infer<typeof AiReportSchemaSchema>;

export const AppConfigSchema = z.object({
  defaults: z.object({
    flowId: z.string(),
  }),
  limits: z.object({
    maxAnswerLength: z.number(),
  }),
});

export type AppConfig = z.infer<typeof AppConfigSchema>;

const HeatInterventionRefSchema = z.object({
  id: z.string(),
  questionId: z.string(),
  priority: z.number(),
});

const HeatBandInterventionsSchema = z.object({
  interventions: z.array(HeatInterventionRefSchema),
});

export const HeatQuestionsConfigSchema = z.object({
  cooldowns: z.object({
    low: z.number(),
    mid: z.number(),
    high: z.number(),
  }),
  bands: z.object({
    low: HeatBandInterventionsSchema,
    mid: HeatBandInterventionsSchema,
    high: HeatBandInterventionsSchema,
  }),
});

export type HeatQuestionsConfig = z.infer<typeof HeatQuestionsConfigSchema>;
export type HeatInterventionRef = z.infer<typeof HeatInterventionRefSchema>;

const SessionSetupOptionSchema = z.object({
  id: z.string(),
  label: BilingualTextSchema,
});

export type SessionSetupOption = z.infer<typeof SessionSetupOptionSchema>;

const SessionSetupLimitsSchema = z.object({
  maxOptionalContextLen: z.number().default(140),
  maxMultiSelect: z.number().default(5),
});

export const SessionSetupConfigSchema = z.object({
  version: z.number(),
  topics: z.array(SessionSetupOptionSchema),
  goals: z.array(SessionSetupOptionSchema),
  avoids: z.array(SessionSetupOptionSchema),
  needs: z.array(SessionSetupOptionSchema),
  triggers: z.array(SessionSetupOptionSchema),
  limits: SessionSetupLimitsSchema,
});

export type SessionSetupConfig = z.infer<typeof SessionSetupConfigSchema>;

export interface ContentBundle {
  questionBank: QuestionBank;
  flows: Flows;
  scoringRules: ScoringRules;
  repairTasks: RepairTasks;
  aiReportSchema: AiReportSchema;
  appConfig: AppConfig;
  sessionSetup: SessionSetupConfig;
  heatQuestions: HeatQuestionsConfig;
  versionMap: Record<string, number>;
}

export const CONFIG_DOC_IDS = [
  'question_bank',
  'flows',
  'scoring_rules',
  'repair_tasks',
  'ai_report_schema',
  'app_config',
  'session_setup',
  'heat_questions',
] as const;

export type ConfigDocId = (typeof CONFIG_DOC_IDS)[number];

export const SCHEMA_MAP: Record<ConfigDocId, z.ZodSchema> = {
  question_bank: QuestionBankSchema,
  flows: FlowsSchema,
  scoring_rules: ScoringRulesSchema,
  repair_tasks: RepairTasksSchema,
  ai_report_schema: AiReportSchemaSchema,
  app_config: AppConfigSchema,
  session_setup: SessionSetupConfigSchema,
  heat_questions: HeatQuestionsConfigSchema,
};
