import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { BottomNav } from "@/components/BottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Heart, ArrowLeft, Check, Users } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { useQuery } from "@tanstack/react-query";

const COMMUNICATION_TAGS = [
  "Direct", "Indirect", "Emotional", "Logical",
  "Avoidant", "Confrontational", "Passive", "Assertive"
];

export default function CoupleSetup() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [partnerName1, setPartnerName1] = useState("");
  const [partnerName2, setPartnerName2] = useState("");
  const [gender1, setGender1] = useState("");
  const [gender2, setGender2] = useState("");
  const [conflictSensitivity, setConflictSensitivity] = useState("medium");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [relationshipDuration, setRelationshipDuration] = useState("");

  const { data: existingProfile } = useQuery({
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

  useEffect(() => {
    if (existingProfile) {
      setPartnerName1(existingProfile.partnerName1 || "");
      setPartnerName2(existingProfile.partnerName2 || "");
      setGender1(existingProfile.gender1 || "");
      setGender2(existingProfile.gender2 || "");
      setConflictSensitivity(existingProfile.conflictSensitivity || "medium");
      setSelectedTags(existingProfile.communicationStyleTags || []);
      setRelationshipDuration(existingProfile.relationshipDuration || "");
    }
  }, [existingProfile]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSave = async () => {
    if (!user?.uid || !partnerName1 || !partnerName2) return;
    setIsSaving(true);
    try {
      await apiRequest("POST", api.coupleProfiles.upsert.path, {
        uid: user.uid,
        partnerName1,
        partnerName2,
        gender1: gender1 || null,
        gender2: gender2 || null,
        conflictSensitivity,
        communicationStyleTags: selectedTags,
        relationshipDuration: relationshipDuration || null,
      });
      setSaved(true);
      setTimeout(() => setLocation("/"), 1200);
    } catch (err) {
      console.error("Failed to save:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="pt-8 px-6 pb-4 flex items-center gap-3">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setLocation("/")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl text-foreground" data-testid="text-page-title">Couple Profile</h1>
          <p className="text-sm text-muted-foreground">Help us personalize your guidance</p>
        </div>
      </header>

      <main className="px-6 space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="w-5 h-5 text-primary" />
              Partner Names
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="partner1">Partner 1</Label>
              <Input
                id="partner1"
                value={partnerName1}
                onChange={(e) => setPartnerName1(e.target.value)}
                placeholder="First name"
                data-testid="input-partner1"
              />
            </div>
            <div>
              <Label htmlFor="partner2">Partner 2</Label>
              <Input
                id="partner2"
                value={partnerName2}
                onChange={(e) => setPartnerName2(e.target.value)}
                placeholder="First name"
                data-testid="input-partner2"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Gender (Partner 1)</Label>
                <Select value={gender1} onValueChange={setGender1}>
                  <SelectTrigger data-testid="select-gender1"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="non-binary">Non-binary</SelectItem>
                    <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Gender (Partner 2)</Label>
                <Select value={gender2} onValueChange={setGender2}>
                  <SelectTrigger data-testid="select-gender2"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="non-binary">Non-binary</SelectItem>
                    <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>Conflict Sensitivity</Label>
              <Select value={conflictSensitivity} onValueChange={setConflictSensitivity}>
                <SelectTrigger data-testid="select-sensitivity"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low - We handle conflict well</SelectItem>
                  <SelectItem value="medium">Medium - It depends on the topic</SelectItem>
                  <SelectItem value="high">High - Conflicts escalate quickly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Relationship Duration</Label>
              <Select value={relationshipDuration} onValueChange={setRelationshipDuration}>
                <SelectTrigger data-testid="select-duration"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="less-than-1-year">Less than 1 year</SelectItem>
                  <SelectItem value="1-3-years">1-3 years</SelectItem>
                  <SelectItem value="3-7-years">3-7 years</SelectItem>
                  <SelectItem value="7-15-years">7-15 years</SelectItem>
                  <SelectItem value="15-plus-years">15+ years</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Communication Style</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Select tags that describe how you both communicate:</p>
            <div className="flex flex-wrap gap-2">
              {COMMUNICATION_TAGS.map((tag) => (
                <Badge
                  key={tag}
                  variant={selectedTags.includes(tag) ? "default" : "outline"}
                  className={`cursor-pointer toggle-elevate ${selectedTags.includes(tag) ? "toggle-elevated" : ""}`}
                  onClick={() => toggleTag(tag)}
                  data-testid={`tag-${tag.toLowerCase()}`}
                >
                  {tag}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Button
          className="w-full"
          onClick={handleSave}
          disabled={!partnerName1 || !partnerName2 || isSaving || saved}
          data-testid="button-save-profile"
        >
          {saved ? (
            <span className="flex items-center gap-2"><Check className="w-4 h-4" /> Saved</span>
          ) : isSaving ? (
            "Saving..."
          ) : (
            <span className="flex items-center gap-2"><Heart className="w-4 h-4" /> Save Profile</span>
          )}
        </Button>
      </main>

      <BottomNav />
    </div>
  );
}
