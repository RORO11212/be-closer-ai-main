import { Timestamp } from 'firebase/firestore';

export type Language = 'he' | 'en';

export type Gender = 'male' | 'female' | 'other' | 'prefer_not' | 'custom';

export type RelationshipDuration = 'lt_1' | '1_3' | '3_7' | '7_plus';

export type ConflictSensitivity = 'low' | 'medium' | 'high';

export type SubscriptionStatus = 'free' | 'premium' | 'grace_period';

export type HeatState = 'calm' | 'rising' | 'high' | 'dangerous';

export type HeatBand = 'low' | 'mid' | 'high';

export type GuidanceMode = 'live_guidance' | 'end_report';

export type RiskFlag = 'none' | 'high';

export type TherapistLinkStatus = 'none' | 'pending' | 'linked' | 'revoked';

export type InviteStatus = 'pending' | 'accepted' | 'declined' | 'expired';

export type ShareLevel = 1 | 2;

export type ClosureQuality = 'none' | 'partial' | 'good';

export type HeatSummary = 'low' | 'medium' | 'high';

export type PeakTrend = 'up' | 'down' | 'flat';

export type AnswerType = 'text' | 'single' | 'multi' | 'scale';

export type RiskLevel = 'low' | 'medium' | 'high';

export interface PartnerInfo {
  name: string;
  gender: Gender;
  customGenderText?: string;
}

export type SubscriptionPlanType = 'free' | 'trial' | 'monthly';
export type SubscriptionPlatform = 'ios' | 'android' | 'web' | 'unknown';

export interface SubscriptionInfo {
  status: SubscriptionStatus;
  isPremium: boolean;
  trialUsed: boolean;
  planType: SubscriptionPlanType;
  expiresAt?: Timestamp | null;
  platform?: SubscriptionPlatform;
  updatedAt?: Timestamp;
}

export interface TherapistPermissions {
  shareLevel: ShareLevel;
  allowTherapistNotes: boolean;
}

export interface LinkedTherapist {
  therapistId: string | null;
  therapistEmail: string | null;
  status: TherapistLinkStatus;
  permissions: TherapistPermissions;
  invitedAt?: Timestamp;
  linkedAt?: Timestamp;
  revokedAt?: Timestamp;
}

export interface UserDoc {
  email: string;
  displayName?: string;
  language: Language;
  onboardingCompleted: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  subscription?: SubscriptionInfo;
}

export interface SessionSetup {
  topicIds: string[];
  goalIds: string[];
  avoidIds: string[];
  needIds: string[];
  triggerIds: string[];
  optionalContext?: string;
}

export interface SessionDerived {
  topicTags: string[];
  needs: string[];
  triggers: string[];
  closureQuality: ClosureQuality;
}

export interface CoupleDoc {
  partnerA: PartnerInfo;
  partnerB: PartnerInfo;
  relationshipDuration?: RelationshipDuration;
  communicationStyleTags?: string[];
  conflictSensitivity?: ConflictSensitivity;
  linkedTherapist?: LinkedTherapist;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SessionAnswer {
  stepId: string;
  questionId: string;
  type: AnswerType;
  value: any;
  ts: Timestamp;
}

export interface InterventionEntry {
  ts: Timestamp;
  band: HeatBand;
  interventionId: string;
  questionId: string;
  answerType: AnswerType;
  answerValue: any;
}

export interface HeatBandSeconds {
  lowSeconds: number;
  midSeconds: number;
  highSeconds: number;
}

export interface HeatSampleEntry {
  ts: Timestamp;
  value: number;
}

export interface SessionDoc {
  uid: string;
  language: Language;
  startedAt: Timestamp;
  endedAt?: Timestamp | null;
  durationSeconds?: number;
  heatState?: HeatState;
  avgLevel?: number;
  peakLevel?: number;
  timeInHigh?: number;
  timeInDangerous?: number;
  breakCount?: number;
  lastStepId?: string | null;
  answers?: SessionAnswer[];
  setup?: SessionSetup;
  derived?: SessionDerived;
  heatBandState?: HeatBand;
  heatBands?: HeatBandSeconds;
  interventionCount?: number;
  lastInterventionAt?: Timestamp;
  interventions?: InterventionEntry[];
  heatSamples?: HeatSampleEntry[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface GuidancePayload {
  title: string;
  situation_summary: string;
  what_to_do_now: Array<{ step: string; reason: string }>;
  questions_to_ask_next: string[];
  micro_script: string;
  repair_suggestion: string;
  risk_flag: RiskFlag;
  language: Language;
}

export interface ReportDoc {
  uid: string;
  sessionId: string;
  mode: GuidanceMode;
  language: Language;
  payload: GuidancePayload;
  createdAt: Timestamp;
}

export interface ContentConfigDoc {
  version: number;
  json: Record<string, any>;
  updatedAt: Timestamp;
  updatedBy?: string;
}

export interface Level1Payload {
  topic: string;
  avgDb: number;
  peakDb: number;
  heatSummary: HeatSummary;
  needs: string[];
  triggers: string[];
  closure: ClosureQuality;
  cleanSummaryText: string;
}

export interface Level2Payload {
  recurringTopics: Array<{ tag: string; count: number }>;
  escalationPatterns: {
    commonTriggerTags: string[];
    avgPeakTrend: PeakTrend;
  };
  recurringNeeds: Array<{ need: string; count: number }>;
  notesForTherapist: string;
}

export interface SharedSummaryDoc {
  uid: string;
  therapistId: string;
  sessionId: string;
  shareLevel: ShareLevel;
  createdAt: Timestamp;
  language: Language;
  coupleNames?: string[];
  payload: {
    level1?: Level1Payload;
    level2?: Level2Payload;
  };
}

export interface TherapistDoc {
  email: string;
  name: string;
  createdAt: Timestamp;
  status: 'active';
  linkedCouples: string[];
}

export interface TherapistInviteDoc {
  uid: string;
  therapistEmail: string;
  status: InviteStatus;
  createdAt: Timestamp;
  expiresAt: Timestamp;
}

export interface TherapistNoteDoc {
  therapistId: string;
  uid: string;
  sessionId?: string;
  createdAt: Timestamp;
  language: Language;
  noteText: string;
  suggestedExerciseId?: string;
}

export interface IntensityTrends {
  weeklyFrequency?: number;
  avgLevel7d?: number;
  peakLevel7d?: number;
  avgPeakTrend?: PeakTrend;
}

export interface PatternDoc {
  uid: string;
  recurringTopics?: Array<{ topic: string; count: number }>;
  triggerMoments?: Array<{ trigger: string; count: number }>;
  recurringNeeds?: Array<{ need: string; count: number }>;
  intensityTrends?: IntensityTrends;
  updatedAt: Timestamp;
}

export interface FeedbackDoc {
  uid: string;
  therapistEmail: string;
  sessionId: string;
  feedbackText: string;
  exerciseSuggestion?: string;
  reflectionQuestion?: string;
  createdAt: Timestamp;
}

export interface BilingualText {
  he: string;
  en: string;
}

export type KnowledgeCategory =
  | 'real_time_conflict_awareness'
  | 'non_violent_communication'
  | 'emotional_regulation'
  | 'relationship_dynamics'
  | 'truth_and_emotional_safety'
  | 'professional_risk_boundaries';

export interface KnowledgeQuestionDoc {
  category: KnowledgeCategory;
  question: BilingualText;
  expertAnswer: BilingualText;
  tags?: string[];
  riskLevel?: RiskLevel;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export const COLLECTIONS = {
  users: 'users',
  couples: 'couples',
  sessions: 'sessions',
  reports: 'reports',
  contentConfigs: 'contentConfigs',
  therapistInvites: 'therapistInvites',
  sharedSummaries: 'sharedSummaries',
  therapists: 'therapists',
  therapistNotes: 'therapistNotes',
  couplePatterns: 'couplePatterns',
  therapistFeedback: 'therapistFeedback',
  knowledgeQuestions: 'knowledgeQuestions',
} as const;
