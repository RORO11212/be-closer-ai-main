import { useSessions } from "@/hooks/use-sessions";
import { useAuth } from "@/hooks/use-auth";
import { BottomNav } from "@/components/BottomNav";
import { AnimatedAuroraBackground } from "@/components/AnimatedAuroraBackground";
import { LogoBrand } from "@/components/LogoBrand";
import { Link } from "wouter";
import { Calendar, ChevronRight, FileText } from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function History() {
  const { user } = useAuth();
  const { data: sessions, isLoading } = useSessions(user?.uid);

  return (
    <AnimatedAuroraBackground>
      <div className="min-h-screen pb-24">
        <header className="px-2 pb-6">
          <LogoBrand size="sm" align="left" />
          <h1 className="text-3xl text-foreground px-4 mb-2" data-testid="text-page-title">History</h1>
          <p className="text-muted-foreground px-4">Review past conflicts and growth.</p>
        </header>

        <div className="px-6 space-y-4">
          {isLoading ? (
            [1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-card rounded-md animate-pulse" data-testid={`skeleton-${i}`} />
            ))
          ) : sessions?.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center">
                <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                  <FileText className="w-8 h-8 text-muted-foreground" />
                </div>
                <h2 className="text-lg font-semibold text-foreground mb-2" data-testid="text-empty-title">
                  No Sessions Yet
                </h2>
                <p className="text-muted-foreground text-sm" data-testid="text-empty-description">
                  Start your first guided session to see your history here.
                </p>
              </CardContent>
            </Card>
          ) : (
            sessions?.map((session: any) => (
              <Link key={session.id} href={`/session/${session.id}/report`}>
                <Card className="hover-elevate cursor-pointer" data-testid={`card-session-${session.id}`}>
                  <CardContent className="flex items-center justify-between gap-4 py-5">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
                        <Calendar className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-foreground" data-testid={`text-session-title-${session.id}`}>
                          Session #{session.id}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {session.startTime ? format(new Date(session.startTime), "MMM d, yyyy") : "Unknown Date"}
                        </p>
                        {session.decibelAvg > 0 && (
                          <Badge variant="outline" className="mt-2 text-xs" data-testid={`badge-avg-${session.id}`}>
                            Avg: {session.decibelAvg} dB
                          </Badge>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                  </CardContent>
                </Card>
              </Link>
            ))
          )}
        </div>

        <BottomNav />
      </div>
    </AnimatedAuroraBackground>
  );
}
