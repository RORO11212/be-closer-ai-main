import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LogOut, Users, FileText, Volume2, Thermometer, RefreshCw } from "lucide-react";
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  limit,
} from "firebase/firestore";

interface Level1Payload {
  topic: string;
  avgDb: number;
  peakDb: number;
  heatSummary: string;
  needs: string[];
  closure: string;
  cleanSummaryText: string;
}

interface SharedSummary {
  id: string;
  uid: string;
  sessionId: string;
  shareLevel: number;
  createdAt: any;
  language: string;
  coupleNames?: string[];
  payload: {
    level1?: Level1Payload;
  };
}

function getHeatColor(heat: string) {
  const lower = heat?.toLowerCase() || "";
  if (lower === "high") return "destructive" as const;
  if (lower === "medium") return "secondary" as const;
  return "outline" as const;
}

function getHeatDotClass(heat: string) {
  const lower = heat?.toLowerCase() || "";
  if (lower === "high") return "bg-red-500";
  if (lower === "medium") return "bg-yellow-500";
  return "bg-green-500";
}

function formatDate(ts: any): string {
  if (!ts) return "";
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function TherapistDashboard() {
  const { user, logout } = useAuth();
  const [summaries, setSummaries] = useState<SharedSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSummaries = async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const q = query(
        collection(db, "sharedSummaries"),
        where("therapistId", "==", user.uid),
        orderBy("createdAt", "desc"),
        limit(100)
      );
      const snapshot = await getDocs(q);
      const results = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as SharedSummary[];
      setSummaries(results);
    } catch (e: any) {
      setError(e.message || "Failed to load summaries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummaries();
  }, [user]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center text-primary">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground" data-testid="text-dashboard-title">
                Therapist Dashboard
              </h1>
              <p className="text-sm text-muted-foreground" data-testid="text-therapist-email">
                {user?.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={fetchSummaries}
              data-testid="button-refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() => logout()}
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-card rounded-md animate-pulse" data-testid={`skeleton-${i}`} />
            ))}
          </div>
        ) : error ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground" data-testid="text-error">
                {error}
              </p>
              <Button variant="outline" className="mt-4" onClick={fetchSummaries}>
                Try Again
              </Button>
            </CardContent>
          </Card>
        ) : summaries.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-muted-foreground" />
              </div>
              <h2 className="text-lg font-semibold text-foreground mb-2" data-testid="text-empty-title">
                No Shared Summaries Yet
              </h2>
              <p className="text-muted-foreground text-sm max-w-md mx-auto" data-testid="text-empty-description">
                When your linked couples share their session summaries with you, they will appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <h2 className="text-lg font-semibold text-foreground" data-testid="text-summaries-heading">
                Shared Summaries
              </h2>
              <Badge variant="secondary" data-testid="badge-summary-count">
                {summaries.length} {summaries.length === 1 ? "summary" : "summaries"}
              </Badge>
            </div>

            {summaries.map((summary) => {
              const level1 = summary.payload?.level1;
              if (!level1) return null;

              return (
                <Card key={summary.id} data-testid={`card-summary-${summary.id}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div>
                        {summary.coupleNames && summary.coupleNames.length >= 2 && (
                          <p className="text-xs text-muted-foreground mb-1" data-testid={`text-couple-${summary.id}`}>
                            {summary.coupleNames[0]} & {summary.coupleNames[1]}
                          </p>
                        )}
                        <CardTitle className="text-base" data-testid={`text-topic-${summary.id}`}>
                          {level1.topic || "Untitled Session"}
                        </CardTitle>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <div className={`w-2 h-2 rounded-full ${getHeatDotClass(level1.heatSummary)}`} />
                          <Badge
                            variant={getHeatColor(level1.heatSummary)}
                            data-testid={`badge-heat-${summary.id}`}
                          >
                            <Thermometer className="w-3 h-3 mr-1" />
                            {level1.heatSummary || "Unknown"}
                          </Badge>
                        </div>
                        <span className="text-xs text-muted-foreground" data-testid={`text-date-${summary.id}`}>
                          {formatDate(summary.createdAt)}
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Volume2 className="w-4 h-4" />
                        <span data-testid={`text-avg-db-${summary.id}`}>
                          Avg: {level1.avgDb ?? "\u2013"} dB
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Volume2 className="w-4 h-4" />
                        <span data-testid={`text-peak-db-${summary.id}`}>
                          Peak: {level1.peakDb ?? "\u2013"} dB
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground" data-testid={`text-closure-${summary.id}`}>
                        Closure: {level1.closure || "\u2013"}
                      </div>
                    </div>

                    {level1.needs && level1.needs.length > 0 && (
                      <div data-testid={`needs-list-${summary.id}`}>
                        <p className="text-sm font-medium text-foreground mb-2">Identified Needs</p>
                        <div className="flex flex-wrap gap-2">
                          {level1.needs.map((need, i) => (
                            <Badge
                              key={i}
                              variant="outline"
                              data-testid={`badge-need-${summary.id}-${i}`}
                            >
                              {need}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {level1.cleanSummaryText && (
                      <div data-testid={`text-clean-summary-${summary.id}`}>
                        <p className="text-sm font-medium text-foreground mb-1">Summary</p>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {level1.cleanSummaryText}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
