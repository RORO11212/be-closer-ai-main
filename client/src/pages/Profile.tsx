import { useAuth } from "@/hooks/use-auth";
import { BottomNav } from "@/components/BottomNav";
import { AnimatedAuroraBackground } from "@/components/AnimatedAuroraBackground";
import { LogoBrand } from "@/components/LogoBrand";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useSessionStats } from "@/hooks/use-sessions";
import { User as UserIcon, LogOut, Star, ShieldCheck, Heart, Edit, Users, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Profile() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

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

  const { data: stats } = useSessionStats(user?.uid);

  const handleLogout = async () => {
    await logout();
  };

  const handleUpgrade = () => {
    if (!user) return;
    const updated = { ...user, subscriptionStatus: "premium" };
    try {
      localStorage.setItem(`profile_${user.uid}`, JSON.stringify(updated));
      window.location.reload();
    } catch {}
  };

  const isPremium = user?.subscriptionStatus === "premium";

  const sensitivityLabels: Record<string, string> = {
    low: "Low - Handle conflict well",
    medium: "Medium - Depends on the topic",
    high: "High - Conflicts escalate quickly",
  };

  const durationLabels: Record<string, string> = {
    "less-than-1-year": "Less than 1 year",
    "1-3-years": "1-3 years",
    "3-7-years": "3-7 years",
    "7-15-years": "7-15 years",
    "15-plus-years": "15+ years",
  };

  return (
    <AnimatedAuroraBackground>
      <div className="min-h-screen pb-24">
        <div className="bg-gradient-to-b from-primary/8 to-transparent pb-8 px-2">
          <LogoBrand size="sm" align="left" />
          <div className="flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-card border-4 border-card shadow-xl flex items-center justify-center mb-4 text-primary relative">
              <UserIcon className="w-10 h-10" />
              {isPremium && (
                <div className="absolute bottom-0 right-0 bg-accent text-accent-foreground p-1.5 rounded-full border-2 border-card">
                  <Star className="w-4 h-4 fill-current" />
                </div>
              )}
            </div>
            <h1 className="text-2xl font-bold" data-testid="text-user-name">
              {user?.name || "User"}
            </h1>
            <p className="text-muted-foreground text-sm" data-testid="text-user-email">
              {user?.email}
            </p>
            <Badge variant={isPremium ? "default" : "secondary"} className="mt-2" data-testid="text-subscription-status">
              {isPremium ? "Premium" : "Free"} Plan
            </Badge>
          </div>
        </div>

        <div className="px-6 space-y-6 mt-4">
          {coupleProfile && (
            <Card data-testid="card-couple-profile">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Heart className="w-5 h-5 text-primary" />
                    Couple Profile
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLocation("/couple-setup")}
                    data-testid="button-edit-couple"
                  >
                    <Edit className="w-3.5 h-3.5 mr-1.5" />
                    Edit
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-foreground" data-testid="text-partner-names">
                    {coupleProfile.partnerName1} & {coupleProfile.partnerName2}
                  </span>
                </div>
                {coupleProfile.conflictSensitivity && (
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-foreground" data-testid="text-sensitivity">
                      Sensitivity: {sensitivityLabels[coupleProfile.conflictSensitivity] || coupleProfile.conflictSensitivity}
                    </span>
                  </div>
                )}
                {coupleProfile.relationshipDuration && (
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-foreground" data-testid="text-duration">
                      Together: {durationLabels[coupleProfile.relationshipDuration] || coupleProfile.relationshipDuration}
                    </span>
                  </div>
                )}
                {coupleProfile.communicationStyleTags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {coupleProfile.communicationStyleTags.map((tag: string) => (
                      <Badge key={tag} variant="outline" className="text-xs" data-testid={`badge-style-${tag.toLowerCase()}`}>
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {!coupleProfile && (
            <Card className="border-dashed border-2 border-primary/20">
              <CardContent className="pt-6 pb-6 text-center">
                <Heart className="w-8 h-8 text-primary/40 mx-auto mb-3" />
                <h3 className="font-semibold text-foreground mb-1">No Couple Profile Yet</h3>
                <p className="text-sm text-muted-foreground mb-4">Set up your couple profile to personalize your experience.</p>
                <Button onClick={() => setLocation("/couple-setup")} data-testid="button-setup-couple">
                  <Heart className="w-4 h-4 mr-2" />
                  Set Up Profile
                </Button>
              </CardContent>
            </Card>
          )}

          {!isPremium && (
            <Card className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground border-0 shadow-lg shadow-primary/20 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
              <CardContent className="pt-6 pb-6 relative z-10">
                <h3 className="font-bold text-lg mb-2 flex items-center gap-2" data-testid="text-upgrade-heading">
                  <ShieldCheck className="w-5 h-5" /> Upgrade to Premium
                </h3>
                <p className="text-primary-foreground/90 text-sm mb-6 leading-relaxed">
                  Get unlimited conflict sessions, detailed PDF reports, and
                  advanced AI insights.
                </p>
                <Button
                  variant="secondary"
                  onClick={handleUpgrade}
                  className="w-full font-bold"
                  data-testid="button-upgrade"
                >
                  Upgrade Now
                </Button>
              </CardContent>
            </Card>
          )}

          {stats && stats.sessionCount > 0 && (
            <Card data-testid="card-session-stats">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Activity className="w-5 h-5 text-primary" />
                  Your Stats
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Sessions</p>
                    <p className="text-lg font-bold text-foreground">{stats.sessionCount}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg. Tension</p>
                    <p className="text-lg font-bold text-foreground">{stats.avgDecibel > 0 ? `${stats.avgDecibel} dB` : "--"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider px-2">
              Settings
            </h4>
            <Card>
              <CardContent className="p-4">
                <Button
                  variant="ghost"
                  onClick={handleLogout}
                  className="w-full justify-start text-destructive"
                  data-testid="button-logout"
                >
                  <LogOut className="w-5 h-5 mr-3" />
                  Sign Out
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="p-4 border border-border/50 rounded-md bg-muted/30" data-testid="legal-disclaimer">
            <p className="text-xs text-muted-foreground text-center leading-relaxed">
              This application provides AI-guided communication support and is not a substitute for professional mental health treatment. It does not provide crisis intervention.
            </p>
          </div>
        </div>

        <BottomNav />
      </div>
    </AnimatedAuroraBackground>
  );
}
