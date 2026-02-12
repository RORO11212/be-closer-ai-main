import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type { GuidanceOutput } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

export function useSessionStats(uid?: string) {
  return useQuery({
    queryKey: ["/api/session-stats", uid],
    queryFn: async () => {
      if (!uid) return null;
      const res = await fetch(`/api/session-stats/${uid}`);
      if (!res.ok) throw new Error("Failed to fetch stats");
      return await res.json() as {
        sessionCount: number;
        avgDecibel: number;
        lastSessionDate: string | null;
        avgPeak: number;
      };
    },
    enabled: !!uid,
  });
}

export function useSessions(uid?: string) {
  return useQuery({
    queryKey: [api.sessions.list.path, uid],
    queryFn: async () => {
      const url = uid ? `${api.sessions.list.path}?uid=${uid}` : api.sessions.list.path;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch sessions");
      return await res.json();
    },
    enabled: !!uid,
  });
}

export function useSessionReport(id: number) {
  return useQuery({
    queryKey: [api.sessions.getReport.path, id],
    queryFn: async () => {
      const url = buildUrl(api.sessions.getReport.path, { id });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch report");
      return await res.json();
    },
    enabled: !!id,
  });
}

export function useStartSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { userId: number; uid?: string; language?: string }) => {
      const res = await apiRequest("POST", api.sessions.start.path, params);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.sessions.list.path] });
    },
  });
}

export function useLogStep() {
  return useMutation({
    mutationFn: async ({ sessionId, ...data }: { sessionId: number; stepId: string; question: string; answer: string }) => {
      const url = buildUrl(api.sessions.logStep.path, { id: sessionId });
      const res = await apiRequest("POST", url, data);
      return await res.json();
    },
  });
}

export function useEndSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, decibelMax, decibelAvg }: { id: number; decibelMax: number; decibelAvg: number }) => {
      const url = buildUrl(api.sessions.end.path, { id });
      const res = await apiRequest("POST", url, { decibelMax, decibelAvg });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.sessions.list.path] });
    },
  });
}

export function useUpdateMetrics() {
  return useMutation({
    mutationFn: async ({ id, ...metrics }: { id: number; avgLevel?: number; peakLevel?: number; timeInHigh?: number; timeInDangerous?: number; breakCount?: number; lastStepId?: string; answers?: Array<{ stepId: string; question: string; answer: string }> }) => {
      const url = buildUrl(api.sessions.updateMetrics.path, { id });
      const res = await apiRequest("POST", url, metrics);
      return await res.json();
    },
  });
}

export function useAiGuidance() {
  return useMutation({
    mutationFn: async (params: { sessionId: number; mode: "live_guidance" | "end_report"; language: "he" | "en"; uid: string }): Promise<GuidanceOutput> => {
      const res = await apiRequest("POST", api.aiGuidance.request.path, params);
      return await res.json();
    },
  });
}

export function useQuestions() {
  return useQuery({
    queryKey: [api.templates.get.path],
    queryFn: async () => {
      const res = await fetch(api.templates.get.path);
      if (!res.ok) throw new Error("Failed to fetch questions");
      return await res.json();
    },
  });
}
