import { API_BASE_URL, CLOUD_FUNCTION_URL } from "./config";
import { auth } from "./firebase";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || `Request failed: ${res.status}`);
  }
  return res.json();
}

export interface GuidanceOutput {
  title: string;
  situation_summary: string;
  what_to_do_now: Array<{ step: string; reason: string }>;
  questions_to_ask_next: string[];
  micro_script: string;
  repair_suggestion: string;
  risk_flag: "none" | "high";
  language: "he" | "en";
}

async function getIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  return user.getIdToken();
}

export const api = {
  login: (username: string) =>
    request<any>("/api/login", { method: "POST", body: JSON.stringify({ username }) }),

  getQuestions: () =>
    request<any[]>("/api/questions"),

  startSession: (userId: string) =>
    request<any>("/api/sessions", { method: "POST", body: JSON.stringify({ userId }) }),

  logStep: (sessionId: number, data: { stepId: string; question: string; answer: string }) =>
    request<any>(`/api/sessions/${sessionId}/log`, { method: "POST", body: JSON.stringify(data) }),

  endSession: (sessionId: number, data: { decibelMax: number; decibelAvg: number }) =>
    request<any>(`/api/sessions/${sessionId}/end`, { method: "POST", body: JSON.stringify(data) }),

  getSessions: (userId: string) =>
    request<any[]>(`/api/sessions?userId=${userId}`),

  getReport: (sessionId: number) =>
    request<any>(`/api/sessions/${sessionId}/report`),

  subscribe: (userId: string) =>
    request<any>(`/api/users/${userId}/subscribe`, { method: "POST", body: JSON.stringify({ plan: "premium" }) }),

  requestAiGuidance: async (params: {
    sessionId: string;
    mode: "live_guidance" | "end_report";
    language: "he" | "en";
  }): Promise<GuidanceOutput> => {
    const token = await getIdToken();
    const res = await fetch(`${CLOUD_FUNCTION_URL}/aiGuidance`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(err || `Guidance request failed: ${res.status}`);
    }
    return res.json();
  },
};
