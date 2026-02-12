import { z } from 'zod';
import { insertUserSchema, insertSessionSchema, insertLogSchema, aiGuidanceInputSchema } from './schema';

export const api = {
  users: {
    login: {
      method: 'POST' as const,
      path: '/api/login' as const,
      input: z.object({ username: z.string() }),
      responses: {
        200: z.any(),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/users/:id' as const,
      responses: {
        200: z.any(),
        404: z.object({ message: z.string() }),
      },
    },
    subscribe: {
      method: 'POST' as const,
      path: '/api/users/:id/subscribe' as const,
      input: z.object({ plan: z.enum(['premium']) }),
      responses: {
        200: z.any(),
      },
    },
  },
  sessions: {
    start: {
      method: 'POST' as const,
      path: '/api/sessions' as const,
      input: z.object({ userId: z.number(), uid: z.string().optional(), language: z.string().optional() }),
      responses: {
        201: z.any(),
      },
    },
    logStep: {
      method: 'POST' as const,
      path: '/api/sessions/:id/log' as const,
      input: insertLogSchema.omit({ sessionId: true }),
      responses: {
        201: z.any(),
      },
    },
    end: {
      method: 'POST' as const,
      path: '/api/sessions/:id/end' as const,
      input: z.object({ decibelMax: z.number(), decibelAvg: z.number() }),
      responses: {
        200: z.any(),
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/sessions' as const,
      responses: {
        200: z.array(z.any()),
      },
    },
    getReport: {
      method: 'GET' as const,
      path: '/api/sessions/:id/report' as const,
      responses: {
        200: z.any(),
        404: z.object({ message: z.string() }),
      },
    },
    updateMetrics: {
      method: 'POST' as const,
      path: '/api/sessions/:id/metrics' as const,
      input: z.object({
        avgLevel: z.number().optional(),
        peakLevel: z.number().optional(),
        timeInHigh: z.number().optional(),
        timeInDangerous: z.number().optional(),
        breakCount: z.number().optional(),
        lastStepId: z.string().optional(),
        answers: z.array(z.object({ stepId: z.string(), question: z.string(), answer: z.string() })).optional(),
      }),
      responses: {
        200: z.any(),
      },
    },
  },
  coupleProfiles: {
    get: {
      method: 'GET' as const,
      path: '/api/couple-profiles/:uid' as const,
      responses: {
        200: z.any(),
        404: z.object({ message: z.string() }),
      },
    },
    upsert: {
      method: 'POST' as const,
      path: '/api/couple-profiles' as const,
      input: z.object({
        uid: z.string(),
        partnerName1: z.string(),
        partnerName2: z.string(),
        gender1: z.string().optional(),
        gender2: z.string().optional(),
        conflictSensitivity: z.string().optional(),
        communicationStyleTags: z.array(z.string()).optional(),
        relationshipDuration: z.string().optional(),
      }),
      responses: {
        200: z.any(),
      },
    },
  },
  aiGuidance: {
    request: {
      method: 'POST' as const,
      path: '/api/aiGuidance' as const,
      input: aiGuidanceInputSchema,
      responses: {
        200: z.any(),
        400: z.object({ message: z.string() }),
        404: z.object({ message: z.string() }),
      },
    },
    getBySession: {
      method: 'GET' as const,
      path: '/api/sessions/:id/guidance' as const,
      responses: {
        200: z.any(),
        404: z.object({ message: z.string() }),
      },
    },
  },
  sessionStats: {
    get: {
      method: 'GET' as const,
      path: '/api/session-stats/:uid' as const,
      responses: {
        200: z.object({
          sessionCount: z.number(),
          avgDecibel: z.number(),
          lastSessionDate: z.string().nullable(),
          avgPeak: z.number(),
        }),
      },
    },
  },
  templates: {
    get: {
      method: 'GET' as const,
      path: '/api/questions' as const,
      responses: {
        200: z.array(z.object({
          id: z.string(),
          text: z.string(),
          type: z.enum(['text', 'scale', 'yesno']),
          options: z.array(z.string()).optional(),
        })),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
