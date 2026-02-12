import { useState, useRef, useMemo } from "react";
import { BottomNav } from "@/components/BottomNav";
import { AnimatedAuroraBackground } from "@/components/AnimatedAuroraBackground";
import { LogoBrand } from "@/components/LogoBrand";
import { DecibelMeter } from "@/components/DecibelMeter";
import { useStartSession, useEndSession, useAiGuidance, useUpdateMetrics, useSessionStats, useSessions } from "@/hooks/use-sessions";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Wind,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  Heart,
  X,
  BarChart3,
  Handshake,
  Activity,
  Flame,
  Brain,
  Zap,
  MessageCircleHeart,
  HeartHandshake,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { GuidanceOutput } from "@shared/schema";
import { vibrateLight, vibrateSuccess } from "@/lib/haptics";

function formatDate(dateStr: string | null) {
  if (!dateStr) return "No sessions yet";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function getEmotionalTone(avgDecibel: number): { tone: string; color: string; gradient: string } {
  if (avgDecibel <= 0) return { tone: "neutral", color: "text-muted-foreground", gradient: "from-muted/30 to-muted/10" };
  if (avgDecibel <= 30) return { tone: "calm", color: "text-teal-500", gradient: "from-teal-500/10 to-emerald-500/5" };
  if (avgDecibel <= 50) return { tone: "warm", color: "text-amber-500", gradient: "from-amber-500/10 to-orange-500/5" };
  if (avgDecibel <= 70) return { tone: "tense", color: "text-orange-500", gradient: "from-orange-500/10 to-red-500/5" };
  return { tone: "heated", color: "text-red-500", gradient: "from-red-500/10 to-red-600/5" };
}

function getPulseLabel(avgDecibel: number): string {
  if (avgDecibel <= 0) return "Ready to Begin";
  if (avgDecibel <= 30) return "Calm & Connected";
  if (avgDecibel <= 50) return "Slightly Elevated";
  if (avgDecibel <= 70) return "Needs Attention";
  return "High Intensity";
}

function getPersonalizedGreeting(
  partnerName1?: string,
  partnerName2?: string,
  sessionCount?: number,
  avgDecibel?: number,
  hour?: number
) {
  const h = hour ?? new Date().getHours();
  const timeGreeting = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";

  if (partnerName1 && partnerName2) {
    if (!sessionCount || sessionCount === 0) {
      return `${timeGreeting}, ${partnerName1} & ${partnerName2}`;
    }
    if ((avgDecibel ?? 0) > 60) {
      return `Let's reset the tone, ${partnerName1} & ${partnerName2}`;
    }
    if ((avgDecibel ?? 0) > 0 && (avgDecibel ?? 0) <= 60) {
      return `You're growing stronger, ${partnerName1} & ${partnerName2}`;
    }
    return `${timeGreeting}, ${partnerName1} & ${partnerName2}`;
  }

  if (sessionCount && sessionCount > 0) {
    if ((avgDecibel ?? 0) > 60) return "Let's reset the tone together";
    return "You're building something strong";
  }
  return `${timeGreeting}`;
}

function getEmotionalSubtitle(sessionCount: number, avgDecibel: number): string {
  if (sessionCount === 0) return "Start your first guided session and discover your patterns together.";
  if (avgDecibel > 60) return "Your recent sessions show some intensity. Let's work on de-escalation.";
  if (avgDecibel > 30) return "You're making progress. Awareness is the first step to change.";
  return "Your communication patterns are looking healthy. Keep it up.";
}

function computeStreak(sessions: any[]): number {
  if (!sessions || sessions.length === 0) return 0;
  const sorted = [...sessions]
    .filter((s: any) => s.endedAt)
    .map((s: any) => new Date(s.endedAt || s.startedAt).toDateString())
    .filter((v, i, a) => a.indexOf(v) === i)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  if (sorted.length === 0) return 0;

  let streak = 1;
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  if (sorted[0] !== today && sorted[0] !== yesterday) return 0;

  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diff = (prev.getTime() - curr.getTime()) / 86400000;
    if (diff <= 1.5) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function computeWeeklyTrend(sessions: any[]): number[] {
  if (!sessions || sessions.length === 0) return [];
  const now = Date.now();
  const weekMs = 7 * 86400000;
  const recent = sessions.filter((s: any) => {
    const d = new Date(s.endedAt || s.startedAt).getTime();
    return now - d < weekMs;
  });

  const buckets = Array(7).fill(null).map(() => ({ sum: 0, count: 0 }));
  recent.forEach((s: any) => {
    const d = new Date(s.endedAt || s.startedAt);
    const dayIdx = 6 - Math.floor((now - d.getTime()) / 86400000);
    if (dayIdx >= 0 && dayIdx < 7) {
      buckets[dayIdx].sum += (s.decibelAvg || s.avgLevel || 0);
      buckets[dayIdx].count += 1;
    }
  });

  return buckets.map(b => b.count > 0 ? Math.round(b.sum / b.count) : 0);
}

const AI_INSIGHTS = [
  "Couples who pause before responding reduce conflict escalation by 40%.",
  "Naming emotions during a disagreement helps both partners feel heard.",
  "Taking a 20-minute break when tension rises leads to better resolutions.",
  "Using 'I feel' statements instead of 'You always' reduces defensiveness.",
  "Partners who reflect after sessions show faster improvement in communication.",
  "Small daily check-ins prevent issues from escalating into larger conflicts.",
  "Acknowledging your partner's perspective first often opens the door to compromise.",
];

function getDailyInsight(): string {
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  return AI_INSIGHTS[dayOfYear % AI_INSIGHTS.length];
}

const REPAIR_ACTIONS = [
  { label: "Say Thank You", icon: HeartHandshake, description: "Express gratitude for something specific" },
  { label: "Take a Breath", icon: Wind, description: "60-second calming exercise" },
  { label: "Check In", icon: MessageCircleHeart, description: "Ask how your partner feels right now" },
];

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

export default function Home() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const userId = 1;
  
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [isConflictMode, setIsConflictMode] = useState(false);
  const [guidance, setGuidance] = useState<GuidanceOutput | null>(null);
  const [showGuidance, setShowGuidance] = useState(false);
  
  const maxDb = useRef(0);
  const sumDb = useRef(0);
  const countDb = useRef(0);
  const timeInHighRef = useRef(0);
  const timeInDangerousRef = useRef(0);
  const lastTickRef = useRef(Date.now());

  const { mutate: startSession, isPending: isStarting } = useStartSession();
  const { mutate: endSession, isPending: isEnding } = useEndSession();
  const { mutate: requestGuidance, isPending: isLoadingGuidance } = useAiGuidance();
  const { mutate: updateMetrics } = useUpdateMetrics();

  const { data: stats } = useSessionStats(user?.uid);
  const { data: sessions } = useSessions(user?.uid);
  const { data: coupleProfile } = useQuery({
    queryKey: ["/api/couple-profiles", user?.uid],
    queryFn: async () => {
      if (!user?.uid) return null;
      const res = await fetch(`/api/couple-profiles/${user.uid}`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to load profile");
      return await res.json();
    },
    enabled: !!user?.uid,
  });

  const sessionCount = stats?.sessionCount ?? 0;
  const avgDecibel = stats?.avgDecibel ?? 0;
  const hasCouple = !!coupleProfile;
  const emotionalTone = getEmotionalTone(avgDecibel);
  const streak = useMemo(() => computeStreak(sessions || []), [sessions]);
  const weeklyTrend = useMemo(() => computeWeeklyTrend(sessions || []), [sessions]);

  const handleStartConflict = () => {
    if (!userId) return;
    vibrateLight();
    startSession({ userId, uid: user?.uid, language: "en" }, {
      onSuccess: (session) => {
        setActiveSessionId(session.id);
        setIsConflictMode(true);
        setGuidance(null);
        setShowGuidance(false);
        maxDb.current = 0;
        sumDb.current = 0;
        countDb.current = 0;
        timeInHighRef.current = 0;
        timeInDangerousRef.current = 0;
        lastTickRef.current = Date.now();
        vibrateSuccess();
      },
    });
  };

  const handleUpdateDecibel = (val: number) => {
    if (val > maxDb.current) maxDb.current = val;
    sumDb.current += val;
    countDb.current += 1;
    const now = Date.now();
    const elapsed = (now - lastTickRef.current) / 1000;
    lastTickRef.current = now;
    if (val > 70) timeInDangerousRef.current += elapsed;
    else if (val > 40) timeInHighRef.current += elapsed;
  };

  const handleGetGuidance = () => {
    if (!activeSessionId || !user?.uid) return;
    vibrateLight();
    const avg = countDb.current > 0 ? sumDb.current / countDb.current : 0;
    updateMetrics({
      id: activeSessionId,
      avgLevel: Math.round(avg),
      peakLevel: Math.round(maxDb.current),
      timeInHigh: Math.round(timeInHighRef.current),
      timeInDangerous: Math.round(timeInDangerousRef.current),
    });
    requestGuidance(
      { sessionId: activeSessionId, mode: "live_guidance", language: "en", uid: user.uid },
      {
        onSuccess: (data) => { setGuidance(data); setShowGuidance(true); },
        onError: (err) => { console.error("Guidance failed:", err); },
      }
    );
  };

  const handleEndConflict = () => {
    if (!activeSessionId || !user?.uid) return;
    vibrateLight();
    const avg = countDb.current > 0 ? sumDb.current / countDb.current : 0;
    updateMetrics({
      id: activeSessionId,
      avgLevel: Math.round(avg),
      peakLevel: Math.round(maxDb.current),
      timeInHigh: Math.round(timeInHighRef.current),
      timeInDangerous: Math.round(timeInDangerousRef.current),
    });
    endSession(
      { id: activeSessionId, decibelMax: Math.round(maxDb.current), decibelAvg: Math.round(avg) },
      {
        onSuccess: () => {
          requestGuidance(
            { sessionId: activeSessionId, mode: "end_report", language: "en", uid: user.uid },
            {
              onSuccess: () => {
                setIsConflictMode(false);
                setShowGuidance(false);
                setGuidance(null);
                setLocation(`/session/${activeSessionId}/wizard`);
              },
              onError: () => {
                setIsConflictMode(false);
                setShowGuidance(false);
                setGuidance(null);
                setLocation(`/session/${activeSessionId}/wizard`);
              },
            }
          );
        },
      }
    );
  };

  return (
    <AnimatedAuroraBackground>
      <motion.div
        className="min-h-screen pb-24"
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <header className="px-2 pb-4">
          <div className="flex items-center justify-between">
            <LogoBrand size="sm" align="left" />
            {streak > 0 && (
              <motion.div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full gradient-primary"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                data-testid="badge-streak"
              >
                <Flame className="w-3.5 h-3.5 text-white" />
                <span className="text-xs font-bold text-white">{streak}</span>
              </motion.div>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl text-foreground leading-tight px-4" data-testid="text-greeting">
            {getPersonalizedGreeting(
              coupleProfile?.partnerName1,
              coupleProfile?.partnerName2,
              sessionCount,
              avgDecibel,
            )}
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed emotional-highlight px-4" data-testid="text-subtitle">
            {getEmotionalSubtitle(sessionCount, avgDecibel)}
          </p>
        </header>

        <main className="px-6 space-y-5">
          <AnimatePresence mode="wait">
            {!isConflictMode ? (
              <motion.div
                key="home"
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-5"
              >
                {sessionCount > 0 && (
                  <motion.div custom={0} variants={cardVariants} initial="hidden" animate="visible">
                    <Card className="glass-card layered-shadow border-0 relative overflow-visible" data-testid="card-pulse">
                      <div className="absolute -top-px left-0 right-0 h-[2px] gradient-primary rounded-t-[inherit]" />
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <div className={`w-2.5 h-2.5 rounded-full ${emotionalTone.tone === 'calm' ? 'bg-teal-500' : emotionalTone.tone === 'warm' ? 'bg-amber-500' : emotionalTone.tone === 'tense' ? 'bg-orange-500' : emotionalTone.tone === 'heated' ? 'bg-red-500' : 'bg-muted-foreground'} animate-pulse`} />
                          Relationship Pulse
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <p className={`text-lg font-bold font-display ${emotionalTone.color}`} data-testid="text-pulse-label">
                              {getPulseLabel(avgDecibel)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Based on {sessionCount} session{sessionCount !== 1 ? "s" : ""}
                            </p>
                          </div>
                          <div className={`w-14 h-14 rounded-full flex items-center justify-center bg-gradient-to-br ${emotionalTone.gradient}`}>
                            <Activity className={`w-6 h-6 ${emotionalTone.color}`} />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="text-center p-2 rounded-lg bg-muted/40">
                            <p className="text-xs text-muted-foreground">Avg</p>
                            <p className="text-sm font-bold text-foreground" data-testid="text-avg-db">{avgDecibel > 0 ? `${avgDecibel}` : "--"}</p>
                          </div>
                          <div className="text-center p-2 rounded-lg bg-muted/40">
                            <p className="text-xs text-muted-foreground">Peak</p>
                            <p className="text-sm font-bold text-foreground" data-testid="text-peak-db">{(stats?.avgPeak ?? 0) > 0 ? `${stats?.avgPeak}` : "--"}</p>
                          </div>
                          <div className="text-center p-2 rounded-lg bg-muted/40">
                            <p className="text-xs text-muted-foreground">Sessions</p>
                            <p className="text-sm font-bold text-foreground" data-testid="text-session-count">{sessionCount}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                {weeklyTrend.length > 0 && weeklyTrend.some(v => v > 0) && (
                  <motion.div custom={1} variants={cardVariants} initial="hidden" animate="visible">
                    <Card className="glass-card layered-shadow border-0" data-testid="card-weekly-trend">
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <BarChart3 className="w-4 h-4 text-primary" />
                          Weekly Heat Trend
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-end gap-1.5 h-20">
                          {weeklyTrend.map((val, i) => {
                            const maxVal = Math.max(...weeklyTrend, 1);
                            const height = val > 0 ? Math.max(12, (val / maxVal) * 100) : 4;
                            const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
                            const d = new Date();
                            d.setDate(d.getDate() - (6 - i));
                            const dayIdx = d.getDay();
                            const dayLabel = dayLabels[dayIdx === 0 ? 6 : dayIdx - 1];
                            return (
                              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                                <motion.div
                                  className={`w-full rounded-md ${val > 0 ? 'gradient-primary' : 'bg-muted/50'}`}
                                  initial={{ height: 0 }}
                                  animate={{ height: `${height}%` }}
                                  transition={{ delay: i * 0.06, duration: 0.4, ease: "easeOut" }}
                                  data-testid={`bar-day-${i}`}
                                />
                                <span className="text-[10px] text-muted-foreground">{dayLabel}</span>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                <motion.div custom={2} variants={cardVariants} initial="hidden" animate="visible">
                  <Card className="glass-card layered-shadow-lg border-0 text-center relative overflow-visible" data-testid="card-start-session">
                    <div className="absolute -top-px left-0 right-0 h-[2px] gradient-primary rounded-t-[inherit]" />
                    <CardContent className="pt-8 pb-8 px-8">
                      <div className="mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-5 gradient-primary animate-shimmer">
                        <Sparkles className="w-9 h-9 text-white" />
                      </div>
                      
                      <h2 className="text-2xl mb-2 gradient-primary-text" data-testid="text-cta-heading">Ready for a Session?</h2>
                      <p className="text-muted-foreground mb-6 text-sm leading-relaxed max-w-xs mx-auto">
                        Start a guided conflict session. We'll monitor voice levels and guide you through resolution.
                      </p>
                      
                      <Button 
                        onClick={handleStartConflict}
                        disabled={isStarting}
                        size="lg"
                        className="w-full gradient-primary border-0 shadow-lg shadow-primary/25"
                        data-testid="button-start-session"
                      >
                        {isStarting ? "Starting..." : "Start Guided Session"}
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div custom={3} variants={cardVariants} initial="hidden" animate="visible">
                  <Card className="glass-card layered-shadow border-0" data-testid="card-ai-insight">
                    <CardContent className="pt-5 pb-5">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
                          <Brain className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1 font-semibold">AI Insight of the Day</p>
                          <p className="text-sm text-foreground leading-relaxed emotional-highlight" data-testid="text-ai-insight">
                            {getDailyInsight()}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div custom={4} variants={cardVariants} initial="hidden" animate="visible">
                  <Card className="glass-card layered-shadow border-0" data-testid="card-quick-repair">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Zap className="w-4 h-4 text-primary" />
                        Quick Repair
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-2">
                        {REPAIR_ACTIONS.map((action, i) => (
                          <Button
                            key={i}
                            variant="ghost"
                            className="flex flex-col items-center gap-2 h-auto py-3 rounded-xl bg-muted/40"
                            onClick={() => vibrateLight()}
                            data-testid={`button-repair-${i}`}
                          >
                            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                              <action.icon className="w-4 h-4 text-primary" />
                            </div>
                            <span className="text-xs font-medium text-foreground text-center leading-tight">{action.label}</span>
                          </Button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div custom={5} variants={cardVariants} initial="hidden" animate="visible">
                  <Card
                    className="glass-card layered-shadow border-0 hover-elevate cursor-pointer"
                    onClick={() => setLocation("/therapist-sharing")}
                    data-testid="card-therapist-sharing"
                  >
                    <CardContent className="flex items-start gap-4 pt-5 pb-5">
                      <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
                        <Handshake className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-base font-bold font-display text-foreground">Therapist Sync</h3>
                          {coupleProfile?.therapistLinked && (
                            <Badge variant="secondary" className="text-[10px]" data-testid="badge-therapist-linked">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Linked
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          Share insights with your therapist, not arguments.
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-muted-foreground mt-1 flex-shrink-0" />
                    </CardContent>
                  </Card>
                </motion.div>

                {!hasCouple && (
                  <motion.div custom={6} variants={cardVariants} initial="hidden" animate="visible">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => setLocation("/couple-setup")}
                      data-testid="button-couple-setup"
                    >
                      <Heart className="w-4 h-4 mr-2" />
                      Set Up Couple Profile
                    </Button>
                  </motion.div>
                )}

                <motion.div custom={7} variants={cardVariants} initial="hidden" animate="visible">
                  <div className="p-4 rounded-xl glass-card border-0" data-testid="legal-disclaimer">
                    <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
                      This application provides AI-guided communication support and is not a substitute for professional mental health treatment. It does not provide crisis intervention.
                    </p>
                  </div>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key="active"
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-4"
              >
                <Card className="glass-card layered-shadow-lg border-0 relative overflow-visible">
                  <div className="absolute -top-px left-0 right-0 h-[2px] gradient-primary rounded-t-[inherit]" />
                  <CardContent className="flex flex-col items-center pt-6 pb-6 relative z-10">
                    <div className="w-full text-center space-y-2">
                      <Badge variant="destructive" className="text-xs uppercase tracking-wider animate-pulse" data-testid="badge-live">
                        <div className="w-2 h-2 rounded-full bg-destructive-foreground mr-1.5" />
                        Live Session
                      </Badge>
                      <h2 className="text-2xl" data-testid="text-session-status">Listening...</h2>
                    </div>

                    <div className="flex-1 flex items-center justify-center w-full animate-meter-glow">
                      <DecibelMeter active={true} onUpdate={handleUpdateDecibel} />
                    </div>

                    <div className="w-full space-y-3">
                      <Button
                        onClick={handleGetGuidance}
                        disabled={isLoadingGuidance}
                        className="w-full gradient-primary border-0 shadow-lg shadow-primary/25"
                        data-testid="button-get-guidance"
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        {isLoadingGuidance ? "Getting AI Guidance..." : "Get AI Guidance"}
                      </Button>

                      <Button 
                        onClick={handleEndConflict}
                        disabled={isEnding}
                        variant="outline"
                        className="w-full"
                        data-testid="button-end-session"
                      >
                        {isEnding ? "Ending..." : "End Session & Reflect"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <AnimatePresence>
                  {showGuidance && guidance && (
                    <GuidanceCard guidance={guidance} onClose={() => setShowGuidance(false)} />
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <BottomNav />
      </motion.div>
    </AnimatedAuroraBackground>
  );
}

function GuidanceCard({ guidance, onClose }: { guidance: GuidanceOutput; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      data-testid="card-guidance"
    >
      <Card className="glass-card layered-shadow border-0">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="w-5 h-5 text-primary" />
              {guidance.title}
            </CardTitle>
            <div className="flex items-center gap-2">
              {guidance.risk_flag === "high" && (
                <Badge variant="destructive" className="text-xs">
                  <ShieldAlert className="w-3 h-3 mr-1" />
                  High Risk
                </Badge>
              )}
              <Button size="icon" variant="ghost" onClick={onClose} data-testid="button-close-guidance">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {guidance.risk_flag === "high" && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md" data-testid="risk-warning">
              <p className="text-sm text-destructive font-medium">
                Please seek professional help. This app is not a crisis service.
              </p>
            </div>
          )}

          <div data-testid="text-situation-summary">
            <p className="text-sm text-muted-foreground leading-relaxed">{guidance.situation_summary}</p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">What to Do Now</h4>
            <div className="space-y-2">
              {guidance.what_to_do_now.map((item, i) => (
                <div key={i} className="flex gap-3 items-start" data-testid={`guidance-step-${i}`}>
                  <div className="mt-0.5 flex-shrink-0 w-6 h-6 rounded-full gradient-primary text-white flex items-center justify-center text-xs font-bold">
                    {i + 1}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.step}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">Micro Script</h4>
            <div className="p-3 rounded-lg gradient-border bg-primary/5" data-testid="text-micro-script">
              <p className="text-sm emotional-highlight text-foreground leading-relaxed">"{guidance.micro_script}"</p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">Repair Suggestion</h4>
            <div className="bg-accent/5 rounded-lg p-3 border border-accent/10" data-testid="text-repair-suggestion">
              <p className="text-sm text-foreground leading-relaxed">{guidance.repair_suggestion}</p>
            </div>
          </div>

          {guidance.questions_to_ask_next.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">Questions to Discuss</h4>
              <ul className="space-y-1.5">
                {guidance.questions_to_ask_next.map((q, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground" data-testid={`guidance-question-${i}`}>
                    <ArrowRight className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
