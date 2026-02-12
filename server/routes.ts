import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { aiGuidanceInputSchema, guidanceOutputSchema, type GuidanceOutput } from "@shared/schema";
import OpenAI from "openai";
import {
  requireFirebaseAuth,
  requirePremiumSubscription,
  requireSessionOwnership,
  type AuthenticatedRequest,
} from "./middleware";
import { getFirestoreSubscription } from "./firebaseAdmin";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const QUESTIONS = [
  { id: "q1", text: "What is the main topic of the conflict?", type: "text" },
  { id: "q2", text: "How intense are your emotions right now? (1-10)", type: "scale", options: ["1", "10"] },
  { id: "q3", text: "Did you feel heard by your partner?", type: "yesno" },
  { id: "q4", text: "What is one thing you can do to de-escalate?", type: "text" }
];

function buildSafeFallback(language: "he" | "en"): GuidanceOutput {
  if (language === "he") {
    return {
      title: "הנחיה לרגע",
      situation_summary: "נראה שאתם עוברים רגע מאתגר. זה בסדר גמור.",
      what_to_do_now: [
        { step: "קחו נשימה עמוקה יחד", reason: "נשימה עמוקה מפחיתה מתח ומאפשרת חשיבה ברורה יותר" },
        { step: "הקשיבו זה לזה ללא הפרעה", reason: "הקשבה פעילה בונה אמון ומפחיתה הסלמה" },
      ],
      questions_to_ask_next: [
        "מה הדבר הכי חשוב לך ברגע הזה?",
        "איך אני יכול/ה לעזור לך להרגיש טוב יותר?",
      ],
      micro_script: "בוא/י ניקח רגע. אני רוצה להבין אותך. ספר/י לי מה את/ה מרגיש/ה.",
      repair_suggestion: "נסו לעשות פעילות קצרה יחד, כמו הליכה קצרה או להכין משקה חם. פעולה משותפת מפחיתה מתח.",
      risk_flag: "none",
      language: "he",
    };
  }
  return {
    title: "Guidance for This Moment",
    situation_summary: "It seems you're going through a challenging moment. That's perfectly okay.",
    what_to_do_now: [
      { step: "Take a deep breath together", reason: "Deep breathing reduces tension and allows clearer thinking" },
      { step: "Listen to each other without interruption", reason: "Active listening builds trust and reduces escalation" },
    ],
    questions_to_ask_next: [
      "What is the most important thing for you right now?",
      "How can I help you feel better?",
    ],
    micro_script: "Let's take a moment. I want to understand you. Tell me what you're feeling.",
    repair_suggestion: "Try doing a small activity together, like a short walk or making a warm drink. Shared actions reduce tension.",
    risk_flag: "none",
    language: "en",
  };
}

function buildStructuredPrompt(params: {
  coupleProfile: any;
  session: any;
  logs: any[];
  mode: "live_guidance" | "end_report";
  language: "he" | "en";
}): string {
  const { coupleProfile, session, logs, mode, language } = params;

  const startTime = session.startTime ? new Date(session.startTime) : new Date();
  const durationMinutes = Math.round((Date.now() - startTime.getTime()) / 60000);

  const prompt: Record<string, any> = {
    CoupleProfile: {
      names: coupleProfile
        ? [coupleProfile.partnerName1, coupleProfile.partnerName2]
        : ["Partner 1", "Partner 2"],
      genders: coupleProfile
        ? [coupleProfile.gender1 || "unknown", coupleProfile.gender2 || "unknown"]
        : ["unknown", "unknown"],
      conflictSensitivity: coupleProfile?.conflictSensitivity || "medium",
      communicationStyleTags: coupleProfile?.communicationStyleTags || [],
      relationshipDuration: coupleProfile?.relationshipDuration || "unknown",
    },
    CurrentContext: {
      currentStepId: session.lastStepId || "unknown",
      latestAnswers: logs.slice(-3).map((l: any) => ({
        step: l.stepId,
        question: l.question,
        answer: l.answer,
      })),
      currentHeatState:
        (session.peakLevel || 0) > 80
          ? "dangerous"
          : (session.peakLevel || 0) > 60
          ? "high"
          : (session.peakLevel || 0) > 40
          ? "medium"
          : "calm",
      latestMeterValues: {
        avg: session.avgLevel || session.decibelAvg || 0,
        peak: session.peakLevel || session.decibelMax || 0,
      },
    },
    SessionMetrics: {
      avgLevel: session.avgLevel || session.decibelAvg || 0,
      peakLevel: session.peakLevel || session.decibelMax || 0,
      timeInHighSeconds: session.timeInHigh || 0,
      timeInDangerousSeconds: session.timeInDangerous || 0,
      breakCount: session.breakCount || 0,
      durationMinutes,
    },
    Mode: mode,
    Language: language,
  };

  return JSON.stringify(prompt, null, 2);
}

const revenueCatWebhookSchema = z.object({
  event: z.object({
    type: z.string(),
    app_user_id: z.string(),
    product_id: z.string().optional(),
    expiration_at_ms: z.number().optional(),
    environment: z.string().optional(),
    store: z.string().optional(),
    is_trial_conversion: z.boolean().optional(),
    period_type: z.string().optional(),
  }),
  api_version: z.string().optional(),
});

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  
  app.post(api.users.login.path, async (req, res) => {
    const { username } = req.body;
    let user = await storage.getUserByUsername(username);
    if (!user) {
      user = await storage.createUser({ username, subscriptionStatus: "free" });
    }
    res.json(user);
  });

  app.get(api.users.get.path, async (req, res) => {
    const user = await storage.getUser(Number(req.params.id));
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  });

  app.post(api.users.subscribe.path, async (req, res) => {
    const user = await storage.updateUserSubscription(Number(req.params.id), "premium");
    res.json(user);
  });

  app.post(api.sessions.start.path, async (req, res) => {
    const session = await storage.createSession({
      userId: req.body.userId,
      uid: req.body.uid,
      language: req.body.language,
    });
    res.status(201).json(session);
  });

  app.get(api.sessions.list.path, async (req, res) => {
    const uid = req.query.uid as string | undefined;
    const userId = req.query.userId ? Number(req.query.userId) : null;
    if (uid) {
      const userSessions = await storage.getSessionsByUid(uid);
      return res.json(userSessions);
    }
    if (!userId) return res.json([]);
    const userSessions = await storage.getSessionsByUser(userId);
    res.json(userSessions);
  });

  app.post(api.sessions.logStep.path, async (req, res) => {
    const log = await storage.createLog({ ...req.body, sessionId: Number(req.params.id) });
    res.status(201).json(log);
  });

  app.post(api.sessions.updateMetrics.path, async (req, res) => {
    const sessionId = Number(req.params.id);
    const updates: any = {};
    if (req.body.avgLevel !== undefined) updates.avgLevel = req.body.avgLevel;
    if (req.body.peakLevel !== undefined) updates.peakLevel = req.body.peakLevel;
    if (req.body.timeInHigh !== undefined) updates.timeInHigh = req.body.timeInHigh;
    if (req.body.timeInDangerous !== undefined) updates.timeInDangerous = req.body.timeInDangerous;
    if (req.body.breakCount !== undefined) updates.breakCount = req.body.breakCount;
    if (req.body.lastStepId !== undefined) updates.lastStepId = req.body.lastStepId;
    if (req.body.answers !== undefined) updates.answers = req.body.answers;
    const session = await storage.updateSession(sessionId, updates);
    res.json(session);
  });

  app.post(api.sessions.end.path, async (req, res) => {
    const sessionId = Number(req.params.id);
    const { decibelMax, decibelAvg } = req.body;

    await storage.updateSession(sessionId, { 
      decibelMax, 
      decibelAvg, 
      endTime: new Date(), 
      status: "completed" 
    });

    const logs = await storage.getLogsBySession(sessionId);

    const prompt = `
      Analyze this couple's conflict session.
      Decibel Max: ${decibelMax} (Volume/intensity).
      Logs: ${JSON.stringify(logs.map(l => ({ question: l.question, answer: l.answer })))}
      
      Provide a compassionate, objective analysis (2-3 sentences) and 3 actionable tips to resolve this specific conflict.
      Format as JSON: { "analysis": "...", "tips": ["tip1", "tip2", "tip3"] }
    `;

    let aiAnalysis = "Analysis unavailable.";
    let actionableTips = ["Take a deep breath.", "Listen actively."];

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });
      const content = JSON.parse(response.choices[0].message.content || "{}");
      aiAnalysis = content.analysis || aiAnalysis;
      actionableTips = content.tips || actionableTips;
    } catch (e) {
      console.error("AI Generation failed:", e);
    }

    const report = await storage.createReport({
      sessionId,
      aiAnalysis,
      actionableTips
    });

    res.json(report);
  });

  app.get(api.sessions.getReport.path, async (req, res) => {
    const report = await storage.getReportBySession(Number(req.params.id));
    if (!report) return res.status(404).json({ message: "Report not found" });
    res.json(report);
  });

  app.get(api.coupleProfiles.get.path, async (req, res) => {
    const profile = await storage.getCoupleProfile(req.params.uid);
    if (!profile) return res.status(404).json({ message: "Profile not found" });
    res.json(profile);
  });

  app.post(api.coupleProfiles.upsert.path, async (req, res) => {
    const profile = await storage.upsertCoupleProfile(req.body);
    res.json(profile);
  });

  app.post(api.aiGuidance.request.path, async (req, res) => {
    try {
      const parsed = aiGuidanceInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input: " + parsed.error.message });
      }

      const { sessionId, mode, language, uid } = parsed.data;

      const session = await storage.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.uid && session.uid !== uid) {
        return res.status(403).json({ message: "Session does not belong to this user" });
      }

      const coupleProfile = await storage.getCoupleProfile(uid);
      const logs = await storage.getLogsBySession(sessionId);

      const structuredInput = buildStructuredPrompt({
        coupleProfile,
        session,
        logs,
        mode,
        language,
      });

      const systemMessage =
        language === "he"
          ? "אתה מטפל זוגי מקצועי. היה רגוע, לא שיפוטי, ומעשי. כל התשובות חייבות להיות בעברית בלבד. החזר JSON תקין בלבד."
          : "You are a professional couples therapist. Be calm, non-judgmental, and actionable. All responses must be in English only. Return valid JSON only.";

      const userMessage = `Based on the following structured session data, provide ${
        mode === "live_guidance" ? "immediate live guidance" : "an end-of-session report"
      } for this couple. Return ONLY a JSON object with these exact fields:
- "title" (string): A brief title for this guidance
- "situation_summary" (string): 2-3 sentence summary of the current situation
- "what_to_do_now" (array of objects with "step" and "reason" fields): 2-4 actionable steps
- "questions_to_ask_next" (array of 2 strings): Questions the couple should discuss
- "micro_script" (string): A word-for-word short script one partner can say to de-escalate
- "repair_suggestion" (string): A concrete repair activity or gesture the couple can do together after the conflict
- "risk_flag" ("none" or "high"): Whether the situation seems concerning. If "high", include de-escalation advice and suggest seeking professional help.
- "language" ("${language}"): Must match the requested language

ALL text must be in ${language === "he" ? "Hebrew" : "English"}.
Tone: calm, non-judgmental, practical, short sentences.

Session data:
${structuredInput}`;

      let guidance: GuidanceOutput;

      try {
        const response = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemMessage },
            { role: "user", content: userMessage },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
          max_tokens: 1500,
        });

        const raw = response.choices[0].message.content || "{}";
        const parsed = JSON.parse(raw);
        const validated = guidanceOutputSchema.safeParse(parsed);

        if (validated.success) {
          guidance = validated.data;
        } else {
          console.error("AI output validation failed:", validated.error.message);
          guidance = { ...buildSafeFallback(language), ...parsed };
          guidance.language = language;
        }
      } catch (aiError) {
        console.error("OpenAI call failed:", aiError);
        guidance = buildSafeFallback(language);
      }

      await storage.createGuidanceReport({
        sessionId,
        uid,
        mode,
        language,
        guidance,
      });

      res.json(guidance);
    } catch (err) {
      console.error("AI Guidance error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.aiGuidance.getBySession.path, async (req, res) => {
    const sessionId = Number(req.params.id);
    const reports = await storage.getGuidanceReportsBySession(sessionId);
    if (reports.length === 0) {
      return res.status(404).json({ message: "No guidance reports found" });
    }
    res.json(reports);
  });

  app.get(api.sessionStats.get.path, async (req, res) => {
    const uid = req.params.uid;
    if (!uid) return res.status(400).json({ message: "uid required" });
    const stats = await storage.getSessionStats(uid);
    res.json(stats);
  });

  app.get(api.templates.get.path, (req, res) => {
    res.json(QUESTIONS);
  });

  app.get("/api/subscription/status", requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const uid = req.firebaseUid!;
      const subscription = await getFirestoreSubscription(uid);

      if (!subscription) {
        return res.json({
          isPremium: false,
          trialUsed: false,
          planType: "free",
          expiresAt: null,
          platform: null,
          status: "free",
        });
      }

      res.json({
        isPremium: subscription.isPremium,
        trialUsed: subscription.trialUsed,
        planType: subscription.planType,
        expiresAt: subscription.expiresAt?.toISOString() || null,
        platform: subscription.platform,
        status: subscription.status,
      });
    } catch (err) {
      console.error("Subscription status error:", err);
      res.status(500).json({ message: "Failed to fetch subscription status" });
    }
  });

  app.post("/api/subscription/verify", requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const uid = req.firebaseUid!;
      const subscription = await getFirestoreSubscription(uid);

      if (!subscription || !subscription.isPremium) {
        return res.json({
          valid: false,
          reason: "no_active_subscription",
          subscription: subscription || null,
        });
      }

      res.json({
        valid: true,
        subscription: {
          isPremium: subscription.isPremium,
          planType: subscription.planType,
          expiresAt: subscription.expiresAt?.toISOString() || null,
          platform: subscription.platform,
        },
      });
    } catch (err) {
      console.error("Subscription verify error:", err);
      res.status(500).json({ message: "Failed to verify subscription" });
    }
  });

  app.post("/api/aiGuidance/secure", requireFirebaseAuth, requirePremiumSubscription, async (req: AuthenticatedRequest, res) => {
    try {
      const uid = req.firebaseUid!;
      const body = { ...req.body, uid };

      const parsed = aiGuidanceInputSchema.safeParse(body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input: " + parsed.error.message });
      }

      const { sessionId, mode, language } = parsed.data;

      const session = await storage.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.uid && session.uid !== uid) {
        return res.status(403).json({ message: "Session does not belong to this user" });
      }

      const coupleProfile = await storage.getCoupleProfile(uid);
      const logs = await storage.getLogsBySession(sessionId);

      const structuredInput = buildStructuredPrompt({
        coupleProfile,
        session,
        logs,
        mode,
        language,
      });

      const systemMessage =
        language === "he"
          ? `אתה מטפל זוגי מקצועי עם התמחות ב:
- הורדת הסלמה בעימותים
- ויסות רגשי
- תקשורת לא אלימה (NVC)
- תיקון יחסים

עליך לספק הנחיה בלבד. אסור לך לתת אבחון, לא להחליף טיפול מקצועי, ולא לתת ייעוץ רפואי.
השתמש בשפה רגועה ומאמתת.
כל התשובות חייבות להיות בעברית בלבד. החזר JSON תקין בלבד.`
          : `You are a professional couples therapist specialized in:
- Conflict de-escalation
- Emotional regulation
- Nonviolent communication (NVC)
- Relationship repair

You must provide guidance only. You must NOT provide psychological diagnosis, crisis instructions, medical advice, or therapy replacement.
Use calm and validating language.
All responses must be in English only. Return valid JSON only.`;

      const userMessage = `Based on the following structured session data, provide ${
        mode === "live_guidance" ? "immediate live guidance" : "an end-of-session report"
      } for this couple. Return ONLY a JSON object with these exact fields:
- "title" (string): A brief title for this guidance
- "situation_summary" (string): 2-3 sentence summary of the current situation
- "what_to_do_now" (array of objects with "step" and "reason" fields): 2-4 actionable steps
- "questions_to_ask_next" (array of 2 strings): Questions the couple should discuss
- "micro_script" (string): A word-for-word short script one partner can say to de-escalate
- "repair_suggestion" (string): A concrete repair activity or gesture the couple can do together after the conflict
- "risk_flag" ("none" or "high"): Whether the situation seems concerning. If "high", encourage emotional pause and calming exercises. Do NOT suggest direct confrontation. Suggest seeking professional help.
- "language" ("${language}"): Must match the requested language

ALL text must be in ${language === "he" ? "Hebrew" : "English"}.
Tone: calm, non-judgmental, practical, short sentences.

Session data:
${structuredInput}`;

      let guidance: GuidanceOutput;

      try {
        const response = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemMessage },
            { role: "user", content: userMessage },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
          max_tokens: 1500,
        });

        const raw = response.choices[0].message.content || "{}";
        const parsedJson = JSON.parse(raw);
        const validated = guidanceOutputSchema.safeParse(parsedJson);

        if (validated.success) {
          guidance = validated.data;
        } else {
          console.error("AI output validation failed:", validated.error.message);
          guidance = { ...buildSafeFallback(language), ...parsedJson };
          guidance.language = language;
        }
      } catch (aiError) {
        console.error("OpenAI call failed:", aiError);
        guidance = buildSafeFallback(language);
      }

      await storage.createGuidanceReport({
        sessionId,
        uid,
        mode,
        language,
        guidance,
      });

      res.json(guidance);
    } catch (err) {
      console.error("Secure AI Guidance error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/webhooks/revenuecat", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const webhookSecret = process.env.REVENUECAT_WEBHOOK_SECRET;

      if (webhookSecret && authHeader !== `Bearer ${webhookSecret}`) {
        return res.status(401).json({ message: "Unauthorized webhook" });
      }

      const parsed = revenueCatWebhookSchema.safeParse(req.body);
      if (!parsed.success) {
        console.error("Invalid RevenueCat webhook payload:", parsed.error.message);
        return res.status(400).json({ message: "Invalid payload" });
      }

      const { event } = parsed.data;
      const { type, app_user_id, expiration_at_ms, store, period_type } = event;

      console.log(`RevenueCat webhook: ${type} for user ${app_user_id}`);

      const admin = await import("firebase-admin");
      const firestore = admin.default.app().firestore();
      const userRef = firestore.collection("users").doc(app_user_id);

      switch (type) {
        case "INITIAL_PURCHASE":
        case "RENEWAL":
        case "PRODUCT_CHANGE": {
          const expiresAt = expiration_at_ms
            ? admin.default.firestore.Timestamp.fromMillis(expiration_at_ms)
            : null;

          const isTrial = period_type === "TRIAL";

          await userRef.set(
            {
              subscription: {
                status: "premium",
                isPremium: true,
                trialUsed: true,
                planType: isTrial ? "trial" : "monthly",
                expiresAt,
                platform: store || "unknown",
                updatedAt: admin.default.firestore.FieldValue.serverTimestamp(),
              },
            },
            { merge: true }
          );
          break;
        }

        case "CANCELLATION":
        case "EXPIRATION": {
          await userRef.set(
            {
              subscription: {
                status: "free",
                isPremium: false,
                planType: "free",
                expiresAt: null,
                updatedAt: admin.default.firestore.FieldValue.serverTimestamp(),
              },
            },
            { merge: true }
          );
          break;
        }

        case "BILLING_ISSUE": {
          const gracePeriodEnd = expiration_at_ms
            ? admin.default.firestore.Timestamp.fromMillis(expiration_at_ms)
            : null;

          await userRef.set(
            {
              subscription: {
                status: "grace_period",
                isPremium: true,
                planType: "monthly",
                expiresAt: gracePeriodEnd,
                updatedAt: admin.default.firestore.FieldValue.serverTimestamp(),
              },
            },
            { merge: true }
          );
          break;
        }

        default:
          console.log(`Unhandled RevenueCat event type: ${type}`);
      }

      res.status(200).json({ received: true });
    } catch (err) {
      console.error("RevenueCat webhook error:", err);
      res.status(500).json({ message: "Webhook processing failed" });
    }
  });

  return httpServer;
}
