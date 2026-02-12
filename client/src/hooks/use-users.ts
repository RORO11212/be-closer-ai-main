import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useLocation } from "wouter";

export function useUser(id?: number) {
  return useQuery({
    queryKey: [api.users.get.path, id],
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.users.get.path, { id });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch user");
      return await res.json();
    },
    enabled: !!id,
  });
}

export function useLogin() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (username: string) => {
      const res = await fetch(api.users.login.path, {
        method: api.users.login.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      if (!res.ok) throw new Error("Login failed");
      return await res.json();
    },
    onSuccess: (data) => {
      // In a real app, this would be handled by HTTP-only cookies
      // For this MVP, we store ID in localStorage to simulate "session"
      localStorage.setItem("userId", String(data.id));
      queryClient.invalidateQueries({ queryKey: [api.users.get.path] });
      setLocation("/");
    },
  });
}

export function useSubscribe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, plan }: { userId: number; plan: 'premium' }) => {
      const url = buildUrl(api.users.subscribe.path, { id: userId });
      const res = await fetch(url, {
        method: api.users.subscribe.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (!res.ok) throw new Error("Subscription failed");
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.users.get.path, data.id] });
    },
  });
}
