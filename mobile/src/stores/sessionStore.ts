import { create } from 'zustand';
import { Timestamp } from 'firebase/firestore';
import { auth } from '../firebase';
import {
  createSession as fsCreateSession,
  updateSession as fsUpdateSession,
  endSession as fsEndSession,
  appendSessionAnswer,
} from '../firestore';
import type { Language, HeatState, HeatBand, SessionAnswer, AnswerType, SessionSetup, InterventionEntry } from '../firestore/schema';
import { api, type GuidanceOutput } from '../api';
import { HeatEngine, type HeatSnapshot } from '../engine/heatEngine';
import { HeatBandEngine, type BandSnapshot } from '../engine/heatBandEngine';
import type { HeatQuestionsConfig, HeatInterventionRef } from '../contentEngine';

const THROTTLE_INTERVAL_MS = 12000;

const heatEngine = new HeatEngine();
const heatBandEngine = new HeatBandEngine();

interface SessionState {
  activeSession: { id: string; startTime: string } | null;
  heatSnapshot: HeatSnapshot;
  bandSnapshot: BandSnapshot;
  pendingIntervention: HeatInterventionRef | null;
  breakCount: number;
  currentStep: number;
  answers: Record<string, string>;
  isPaused: boolean;
  guidance: GuidanceOutput | null;
  guidanceLoading: boolean;
  guidanceError: string | null;
  lastFirestoreWriteAt: number;
  startSession: (language?: Language, setup?: SessionSetup) => Promise<void>;
  logStep: (data: { stepId: string; questionId: string; answer: string; type?: AnswerType }) => Promise<void>;
  endSession: (language?: Language) => Promise<GuidanceOutput | null>;
  feedReading: (rawLevel: number) => void;
  setAnswer: (questionId: string, answer: string) => void;
  nextStep: () => void;
  previousStep: () => void;
  togglePause: () => void;
  reset: () => void;
  requestGuidance: (mode: 'live_guidance' | 'end_report', language: Language) => Promise<GuidanceOutput | null>;
  clearGuidance: () => void;
  throttledWriteMetrics: () => Promise<void>;
  incrementBreakCount: () => void;
  acknowledgeBreak: () => void;
  addDecibelReading: (db: number) => void;
  updateSessionMetrics: () => Promise<void>;
  setHeatQuestionsConfig: (config: HeatQuestionsConfig) => void;
  recordInterventionAnswer: (entry: InterventionEntry) => void;
  dismissIntervention: () => void;
}

const defaultHeatSnapshot: HeatSnapshot = {
  heatState: 'calm',
  smoothedLevel: 0,
  breakTriggered: false,
  timeInHigh: 0,
  timeInDangerous: 0,
  peakLevel: 0,
  avgLevel: 0,
};

const defaultBandSnapshot: BandSnapshot = {
  band: 'low',
  smoothedPercent: 0,
  interventionDue: null,
  bandSeconds: { lowSeconds: 0, midSeconds: 0, highSeconds: 0 },
};

export const useSessionStore = create<SessionState>((set, get) => ({
  activeSession: null,
  heatSnapshot: { ...defaultHeatSnapshot },
  bandSnapshot: { ...defaultBandSnapshot },
  pendingIntervention: null,
  breakCount: 0,
  currentStep: 0,
  answers: {},
  isPaused: false,
  guidance: null,
  guidanceLoading: false,
  guidanceError: null,
  lastFirestoreWriteAt: 0,

  startSession: async (language: Language = 'en', setup?: SessionSetup) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Not authenticated');

    heatEngine.reset();
    heatBandEngine.reset();
    const sessionId = await fsCreateSession(user.uid, language, setup);
    set({
      activeSession: { id: sessionId, startTime: new Date().toISOString() },
      heatSnapshot: { ...defaultHeatSnapshot },
      bandSnapshot: { ...defaultBandSnapshot },
      pendingIntervention: null,
      breakCount: 0,
      currentStep: 0,
      answers: {},
      isPaused: false,
      guidance: null,
      guidanceError: null,
      lastFirestoreWriteAt: 0,
    });
  },

  feedReading: (rawLevel: number) => {
    const snapshot = heatEngine.tick(rawLevel);

    const maxDb = 100;
    const percent = Math.min(1, Math.max(0, rawLevel / maxDb));
    const nowMs = Date.now();
    const bandSnap = heatBandEngine.feedReading(percent, nowMs);

    const updates: Partial<SessionState> = {
      heatSnapshot: snapshot,
      bandSnapshot: bandSnap,
    };

    if (bandSnap.interventionDue && !get().pendingIntervention) {
      updates.pendingIntervention = bandSnap.interventionDue;
    }

    set(updates as any);

    const lastWrite = get().lastFirestoreWriteAt;
    if (nowMs - lastWrite >= THROTTLE_INTERVAL_MS) {
      get().throttledWriteMetrics();
    }
  },

  addDecibelReading: (db: number) => {
    get().feedReading(db);
  },

  throttledWriteMetrics: async () => {
    const session = get().activeSession;
    if (!session) return;

    const snap = get().heatSnapshot;
    const bandSecs = heatBandEngine.getBandSeconds();
    set({ lastFirestoreWriteAt: Date.now() });

    try {
      await fsUpdateSession(session.id, {
        heatState: snap.heatState,
        avgLevel: snap.avgLevel,
        peakLevel: snap.peakLevel,
        timeInHigh: snap.timeInHigh,
        timeInDangerous: snap.timeInDangerous,
        breakCount: get().breakCount,
        heatBandState: heatBandEngine.getCurrentBand(),
        heatBands: bandSecs,
        interventionCount: heatBandEngine.getInterventionCount(),
      } as any);
    } catch {}
  },

  updateSessionMetrics: async () => {
    await get().throttledWriteMetrics();
  },

  incrementBreakCount: () => {
    set((s) => ({ breakCount: s.breakCount + 1 }));
  },

  acknowledgeBreak: () => {
    heatEngine.acknowledgeBreak();
  },

  logStep: async (data) => {
    const session = get().activeSession;
    if (!session) return;

    const answer: SessionAnswer = {
      stepId: data.stepId,
      questionId: data.questionId,
      type: data.type || 'text',
      value: data.answer,
      ts: Timestamp.now(),
    };

    try {
      await appendSessionAnswer(session.id, answer);
    } catch {}
  },

  endSession: async (language: Language = 'en') => {
    const session = get().activeSession;
    if (!session) return null;

    const snap = get().heatSnapshot;
    const elapsed = Math.round((Date.now() - new Date(session.startTime).getTime()) / 1000);

    const bandSecs = heatBandEngine.getBandSeconds();
    const interventionLog = heatBandEngine.getInterventionLog();
    const heatSamples = heatBandEngine.getSamples();

    const doEnd = async (attempt: number): Promise<void> => {
      try {
        await fsEndSession(session.id, {
          avgLevel: snap.avgLevel,
          peakLevel: snap.peakLevel,
          timeInHigh: snap.timeInHigh,
          timeInDangerous: snap.timeInDangerous,
          durationSeconds: elapsed,
          heatBandState: heatBandEngine.getCurrentBand(),
          heatBands: bandSecs,
          interventionCount: interventionLog.length,
          interventions: interventionLog,
          heatSamples,
        } as any);
      } catch (err) {
        if (attempt < 1) {
          await new Promise((r) => setTimeout(r, 1500));
          return doEnd(attempt + 1);
        }
      }
    };

    await doEnd(0);

    let endReport: GuidanceOutput | null = null;
    try {
      endReport = await get().requestGuidance('end_report', language);
    } catch {}

    set({
      activeSession: null,
      heatSnapshot: { ...defaultHeatSnapshot },
      bandSnapshot: { ...defaultBandSnapshot },
      pendingIntervention: null,
      breakCount: 0,
      currentStep: 0,
      answers: {},
      isPaused: false,
    });

    heatEngine.reset();
    heatBandEngine.reset();
    return endReport;
  },

  requestGuidance: async (mode, language) => {
    const session = get().activeSession;
    if (!session) return null;

    set({ guidanceLoading: true, guidanceError: null });

    try {
      await get().throttledWriteMetrics();

      const guidance = await api.requestAiGuidance({
        sessionId: session.id,
        mode,
        language,
      });

      set({ guidance, guidanceLoading: false });
      return guidance;
    } catch (err: any) {
      const msg = err.message || 'Failed to get guidance';
      set({ guidanceError: msg, guidanceLoading: false });
      return null;
    }
  },

  clearGuidance: () => {
    set({ guidance: null, guidanceError: null });
  },

  setAnswer: (questionId: string, answer: string) => {
    set((state) => ({ answers: { ...state.answers, [questionId]: answer } }));
  },

  nextStep: () => {
    set((state) => ({ currentStep: state.currentStep + 1 }));
  },

  previousStep: () => {
    set((state) => ({ currentStep: Math.max(0, state.currentStep - 1) }));
  },

  togglePause: () => {
    set((state) => ({ isPaused: !state.isPaused }));
  },

  reset: () => {
    heatEngine.reset();
    heatBandEngine.reset();
    set({
      activeSession: null,
      heatSnapshot: { ...defaultHeatSnapshot },
      bandSnapshot: { ...defaultBandSnapshot },
      pendingIntervention: null,
      breakCount: 0,
      currentStep: 0,
      answers: {},
      isPaused: false,
      guidance: null,
      guidanceLoading: false,
      guidanceError: null,
      lastFirestoreWriteAt: 0,
    });
  },

  setHeatQuestionsConfig: (config: HeatQuestionsConfig) => {
    heatBandEngine.setHeatConfig(config);
  },

  recordInterventionAnswer: (entry: InterventionEntry) => {
    heatBandEngine.recordIntervention(entry);
    set({ pendingIntervention: null });
  },

  dismissIntervention: () => {
    const pending = get().pendingIntervention;
    if (pending) {
      heatBandEngine.dismissIntervention(pending.id, get().bandSnapshot.band, Date.now());
    }
    set({ pendingIntervention: null });
  },
}));
