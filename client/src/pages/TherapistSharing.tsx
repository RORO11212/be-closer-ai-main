import { useState } from "react";
import { BottomNav } from "@/components/BottomNav";
import { AnimatedAuroraBackground } from "@/components/AnimatedAuroraBackground";
import { LogoBrand } from "@/components/LogoBrand";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Shield,
  Eye,
  BarChart3,
  MessageSquare,
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from "lucide-react";

export default function TherapistSharing() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const [shareTopic, setShareTopic] = useState(true);
  const [shareAvgDb, setShareAvgDb] = useState(true);
  const [shareNeeds, setShareNeeds] = useState(true);
  const [shareSummary, setShareSummary] = useState(true);
  const [sharePatterns, setSharePatterns] = useState(false);
  const [shareTriggers, setShareTriggers] = useState(false);

  return (
    <AnimatedAuroraBackground>
      <div className="min-h-screen pb-24">
        <header className="px-2 pb-6">
          <LogoBrand size="sm" align="left" />
          <h1 className="text-3xl text-foreground px-4" data-testid="text-page-title">
            Therapist Sharing
          </h1>
          <p className="text-muted-foreground mt-1 px-4">
            Share insights, not arguments.
          </p>
        </header>

        <main className="px-6 space-y-6">
          <Card className="border-primary/10 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-green-500/50 via-green-500 to-green-500/50" />
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Shield className="w-5 h-5 text-green-600" />
                Level 1 - Summary Sharing
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Share clean, anonymized summaries with your therapist. No raw messages are ever shared.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="share-topic" className="flex items-center gap-2 cursor-pointer">
                  <Eye className="w-4 h-4 text-muted-foreground" />
                  Share session topic
                </Label>
                <Switch id="share-topic" checked={shareTopic} onCheckedChange={setShareTopic} data-testid="switch-share-topic" />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="share-avg-db" className="flex items-center gap-2 cursor-pointer">
                  <BarChart3 className="w-4 h-4 text-muted-foreground" />
                  Share average decibel level
                </Label>
                <Switch id="share-avg-db" checked={shareAvgDb} onCheckedChange={setShareAvgDb} data-testid="switch-share-avg-db" />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="share-needs" className="flex items-center gap-2 cursor-pointer">
                  <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
                  Share recurring needs
                </Label>
                <Switch id="share-needs" checked={shareNeeds} onCheckedChange={setShareNeeds} data-testid="switch-share-needs" />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="share-summary" className="flex items-center gap-2 cursor-pointer">
                  <MessageSquare className="w-4 h-4 text-muted-foreground" />
                  Share closing summary
                </Label>
                <Switch id="share-summary" checked={shareSummary} onCheckedChange={setShareSummary} data-testid="switch-share-summary" />
              </div>
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-md">
                <Lock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <p className="text-xs text-muted-foreground">
                  Raw messages and session recordings are never shared.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/10 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-yellow-500/50 via-yellow-500 to-yellow-500/50" />
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <BarChart3 className="w-5 h-5 text-yellow-600" />
                Level 2 - Pattern Sharing
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Allow your therapist to see behavioral patterns and triggers across sessions.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="share-patterns" className="flex items-center gap-2 cursor-pointer">
                  <BarChart3 className="w-4 h-4 text-muted-foreground" />
                  Recurring themes & decibel patterns
                </Label>
                <Switch id="share-patterns" checked={sharePatterns} onCheckedChange={setSharePatterns} data-testid="switch-share-patterns" />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="share-triggers" className="flex items-center gap-2 cursor-pointer">
                  <AlertTriangle className="w-4 h-4 text-muted-foreground" />
                  Common triggers & escalation patterns
                </Label>
                <Switch id="share-triggers" checked={shareTriggers} onCheckedChange={setShareTriggers} data-testid="switch-share-triggers" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/10 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500/50 via-blue-500 to-blue-500/50" />
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <MessageSquare className="w-5 h-5 text-blue-600" />
                Level 3 - Therapist Feedback
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Your therapist can leave async comments, suggest exercises, and reflection questions. No real-time messaging.
              </p>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-muted/30 rounded-md text-center">
                <p className="text-sm text-muted-foreground mb-3">
                  Connect with a therapist to enable async feedback.
                </p>
                <Button variant="outline" data-testid="button-invite-therapist">
                  <Mail className="w-4 h-4 mr-2" />
                  Invite Therapist via Email
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <Shield className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-foreground">Your Privacy</h3>
              </div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  Raw arguments are never shared
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  You control every field your therapist sees
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  You can revoke access at any time
                </li>
              </ul>
            </CardContent>
          </Card>

          <div className="p-4 border border-border/50 rounded-md bg-muted/30">
            <p className="text-xs text-muted-foreground text-center leading-relaxed">
              This application provides AI-guided communication support and is not a substitute for professional mental health treatment. It does not provide crisis intervention.
            </p>
          </div>
        </main>

        <BottomNav />
      </div>
    </AnimatedAuroraBackground>
  );
}
