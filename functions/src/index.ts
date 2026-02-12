import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import OpenAI from "openai";
import { z } from "zod";

admin.initializeApp();
const firestore = admin.firestore();

const guidanceInputSchema = z.object({
  sessionId: z.string(),
  mode: z.enum(["live_guidance", "end_report"]),
  language: z.enum(["he", "en"]),
});

const guidanceOutputSchema = z.object({
  title: z.string(),
  situation_summary: z.string(),
  what_to_do_now: z.array(z.object({ step: z.string(), reason: z.string() })),
  questions_to_ask_next: z.array(z.string()),
  micro_script: z.string(),
  repair_suggestion: z.string(),
  risk_flag: z.enum(["none", "high"]),
  language: z.enum(["he", "en"]),
});

type GuidanceOutput = z.infer<typeof guidanceOutputSchema>;

function buildSafeFallback(language: "he" | "en"): GuidanceOutput {
  if (language === "he") {
    return {
      title: "הנחיה לרגע",
      situation_summary:
        "נראה שאתם עוברים רגע מאתגר. זה בסדר גמור.",
      what_to_do_now: [
        {
          step: "קחו נשימה עמוקה יחד",
          reason: "נשימה עמוקה מפחיתה מתח ומאפשרת חשיבה ברורה יותר",
        },
        {
          step: "הקשיבו זה לזה ללא הפרעה",
          reason: "הקשבה פעילה בונה אמון ומפחיתה הסלמה",
        },
      ],
      questions_to_ask_next: [
        "מה הדבר הכי חשוב לך ברגע הזה?",
        "איך אני יכול/ה לעזור לך להרגיש טוב יותר?",
      ],
      micro_script:
        "בוא/י ניקח רגע. אני רוצה להבין אותך. ספר/י לי מה את/ה מרגיש/ה.",
      repair_suggestion:
        "נסו לעשות פעילות קצרה יחד, כמו הליכה קצרה או להכין משקה חם. פעולה משותפת מפחיתה מתח.",
      risk_flag: "none",
      language: "he",
    };
  }
  return {
    title: "Guidance for This Moment",
    situation_summary:
      "It seems you're going through a challenging moment. That's perfectly okay.",
    what_to_do_now: [
      {
        step: "Take a deep breath together",
        reason: "Deep breathing reduces tension and allows clearer thinking",
      },
      {
        step: "Listen to each other without interruption",
        reason: "Active listening builds trust and reduces escalation",
      },
    ],
    questions_to_ask_next: [
      "What is the most important thing for you right now?",
      "How can I help you feel better?",
    ],
    micro_script:
      "Let's take a moment. I want to understand you. Tell me what you're feeling.",
    repair_suggestion:
      "Try doing a small activity together, like a short walk or making a warm drink. Shared actions reduce tension.",
    risk_flag: "none",
    language: "en",
  };
}

function computeHeatState(session: any): string {
  const peak = session.peakLevel || 0;
  if (peak > 80) return "dangerous";
  if (peak > 60) return "high";
  if (peak > 40) return "medium";
  return "calm";
}

function buildStructuredPrompt(params: {
  coupleProfile: any;
  session: any;
  mode: "live_guidance" | "end_report";
  language: "he" | "en";
}): string {
  const { coupleProfile, session, mode, language } = params;

  const startedAt = session.startedAt?.toDate
    ? session.startedAt.toDate()
    : new Date(session.startedAt || Date.now());
  const durationMinutes = Math.round(
    (Date.now() - startedAt.getTime()) / 60000
  );

  const prompt: Record<string, any> = {
    CoupleProfile: {
      names: coupleProfile
        ? [
            coupleProfile.partnerA?.name || "Partner A",
            coupleProfile.partnerB?.name || "Partner B",
          ]
        : ["Partner A", "Partner B"],
      genders: coupleProfile
        ? [
            coupleProfile.partnerA?.gender || "unknown",
            coupleProfile.partnerB?.gender || "unknown",
          ]
        : ["unknown", "unknown"],
      conflictSensitivity: coupleProfile?.conflictSensitivity || "medium",
      communicationStyleTags: coupleProfile?.communicationStyleTags || [],
      relationshipDuration: coupleProfile?.relationshipDuration || "unknown",
    },
    CurrentContext: {
      currentStepId: session.lastStepId || "unknown",
      latestAnswers: (session.answers || []).slice(-3).map((a: any) => ({
        step: a.stepId,
        question: a.questionId || a.stepId,
        answer: a.value,
      })),
      currentHeatState: session.heatState || computeHeatState(session),
      latestMeterValues: {
        avg: session.avgLevel || 0,
        peak: session.peakLevel || 0,
      },
    },
    SessionMetrics: {
      avgLevel: session.avgLevel || 0,
      peakLevel: session.peakLevel || 0,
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

export const aiGuidance = functions.https.onRequest(async (req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ message: "Method not allowed" });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ message: "Missing or invalid Authorization header" });
    return;
  }

  const idToken = authHeader.split("Bearer ")[1];
  let uid: string;

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    uid = decoded.uid;
  } catch (err) {
    res.status(401).json({ message: "Invalid or expired Firebase ID token" });
    return;
  }

  const parsed = guidanceInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid input: " + parsed.error.message });
    return;
  }

  const { sessionId, mode, language } = parsed.data;

  try {
    const sessionDoc = await firestore
      .collection("sessions")
      .doc(sessionId)
      .get();

    if (!sessionDoc.exists) {
      res.status(404).json({ message: "Session not found" });
      return;
    }

    const sessionData = sessionDoc.data()!;
    if (sessionData.uid !== uid) {
      res.status(403).json({ message: "Session does not belong to this user" });
      return;
    }

    const [userDoc, coupleDoc] = await Promise.all([
      firestore.collection("users").doc(uid).get(),
      firestore.collection("couples").doc(uid).get(),
    ]);

    const coupleProfile = coupleDoc.exists ? coupleDoc.data() : null;

    const structuredInput = buildStructuredPrompt({
      coupleProfile,
      session: sessionData,
      mode,
      language,
    });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error("OPENAI_API_KEY not set");
      res.json(buildSafeFallback(language));
      return;
    }

    const openai = new OpenAI({ apiKey });

    const systemMessage =
      language === "he"
        ? "אתה מטפל זוגי מקצועי. היה רגוע, לא שיפוטי, ומעשי. משפטים קצרים. כל התשובות חייבות להיות בעברית בלבד. החזר JSON תקין בלבד."
        : "You are a professional couples therapist. Be calm, non-judgmental, and actionable. Short sentences. All responses must be in English only. Return valid JSON only.";

    const userMessage = `Based on the following structured session data, provide ${
      mode === "live_guidance"
        ? "immediate live guidance"
        : "an end-of-session report"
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
No explicit or graphic content.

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
      const parsedOutput = JSON.parse(raw);
      const validated = guidanceOutputSchema.safeParse(parsedOutput);

      if (validated.success) {
        guidance = validated.data;
      } else {
        console.error(
          "AI output validation failed:",
          validated.error.message
        );
        guidance = { ...buildSafeFallback(language), ...parsedOutput };
        guidance.language = language;
        const revalidated = guidanceOutputSchema.safeParse(guidance);
        if (!revalidated.success) {
          guidance = buildSafeFallback(language);
        }
      }
    } catch (aiError) {
      console.error("OpenAI call failed:", aiError);
      guidance = buildSafeFallback(language);
    }

    const reportRef = firestore.collection("reports").doc();
    await reportRef.set({
      sessionId,
      uid,
      mode,
      language,
      guidance,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json(guidance);
  } catch (err) {
    console.error("AI Guidance error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

const shareSummaryInputSchema = z.object({
  sessionId: z.string(),
  shareLevel: z.union([z.literal(1), z.literal(2)]),
  selectedFields: z.object({
    topic: z.boolean(),
    decibels: z.boolean(),
    needs: z.boolean(),
    closure: z.boolean(),
  }),
  language: z.enum(["he", "en"]),
});

export const shareSummary = functions.https.onRequest(async (req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ message: "Method not allowed" });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ message: "Missing or invalid Authorization header" });
    return;
  }

  const idToken = authHeader.split("Bearer ")[1];
  let uid: string;

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    uid = decoded.uid;
  } catch (err) {
    res.status(401).json({ message: "Invalid or expired Firebase ID token" });
    return;
  }

  const parsed = shareSummaryInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid input: " + parsed.error.message });
    return;
  }

  const { sessionId, shareLevel, selectedFields, language } = parsed.data;

  try {
    const sessionDoc = await firestore
      .collection("sessions")
      .doc(sessionId)
      .get();

    if (!sessionDoc.exists) {
      res.status(404).json({ message: "Session not found" });
      return;
    }

    const sessionData = sessionDoc.data()!;
    if (sessionData.uid !== uid) {
      res.status(403).json({ message: "Session does not belong to this user" });
      return;
    }

    const coupleDoc = await firestore.collection("couples").doc(uid).get();
    if (!coupleDoc.exists) {
      res.status(404).json({ message: "Couple profile not found" });
      return;
    }

    const coupleData = coupleDoc.data()!;
    if (!coupleData.linkedTherapist || coupleData.linkedTherapist.status !== "linked") {
      res.status(403).json({ message: "No linked therapist found" });
      return;
    }

    const therapistId = coupleData.linkedTherapist.therapistId;
    const partnerAName = coupleData.partnerA?.name || "Partner A";
    const partnerBName = coupleData.partnerB?.name || "Partner B";
    const derived = sessionData.derived || {};
    const avgDb = sessionData.avgLevel || 0;
    const peakDb = sessionData.peakLevel || 0;
    const topics = derived.topicTags && derived.topicTags.length > 0
      ? derived.topicTags.join(", ")
      : (language === "he" ? "לא צוין" : "Not specified");
    const heatSummary = avgDb < 35 ? "low" : avgDb < 55 ? "medium" : "high";
    const needsArr: string[] = Array.isArray(derived.needs) ? derived.needs : [];
    const closure = derived.closureQuality || "none";

    const summaryParts: string[] = [];

    if (selectedFields.topic && topics !== "Not specified" && topics !== "לא צוין") {
      summaryParts.push(
        language === "en"
          ? `Topics around ${topics} came up.`
          : `עלו נושאים סביב ${topics}.`
      );
    }

    if (selectedFields.decibels) {
      const heatText =
        heatSummary === "high"
          ? (language === "en" ? "Emotional load increased significantly." : "הייתה עלייה משמעותית בעומס רגשי.")
          : heatSummary === "medium"
          ? (language === "en" ? "Emotional load increased moderately." : "הייתה עלייה מתונה בעומס רגשי.")
          : (language === "en" ? "Emotional load remained low." : "העומס הרגשי היה נמוך.");
      summaryParts.push(heatText);
    }

    if (selectedFields.needs && needsArr.length > 0) {
      summaryParts.push(
        language === "en"
          ? `Recurring need: ${needsArr.join(", ")}.`
          : `הצורך המרכזי שחזר: ${needsArr.join(", ")}.`
      );
    }

    if (selectedFields.closure) {
      const closureLabel =
        closure === "good"
          ? (language === "en" ? "Closure: good." : "סגירה: טובה.")
          : closure === "partial"
          ? (language === "en" ? "Closure: partial." : "סגירה: חלקית.")
          : (language === "en" ? "Closure: none." : "סגירה: לא הושלמה.");
      summaryParts.push(closureLabel);
    }

    const cleanSummaryText = summaryParts.join(" ") || (language === "en" ? "Session summary shared." : "סיכום פגישה שותף.");

    const level1: Record<string, any> = {
      cleanSummaryText,
    };

    if (selectedFields.topic) level1.topic = topics;
    if (selectedFields.decibels) {
      level1.avgDb = avgDb;
      level1.peakDb = peakDb;
      level1.heatSummary = heatSummary;
    }
    if (selectedFields.needs) level1.needs = needsArr;
    if (selectedFields.closure) level1.closure = closure;

    const docData = {
      uid,
      therapistId,
      sessionId,
      shareLevel,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      language,
      coupleNames: [partnerAName, partnerBName],
      payload: { level1 },
    };

    const docRef = await firestore.collection("sharedSummaries").add(docData);

    res.json({ id: docRef.id, ...docData });
  } catch (err) {
    console.error("shareSummary error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

const buildPatternsInputSchema = z.object({
  rangeDays: z.number().default(30),
  language: z.enum(["he", "en"]),
});

export const buildPatterns = functions.https.onRequest(async (req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ message: "Method not allowed" });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ message: "Missing or invalid Authorization header" });
    return;
  }

  const idToken = authHeader.split("Bearer ")[1];
  let uid: string;

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    uid = decoded.uid;
  } catch (err) {
    res.status(401).json({ message: "Invalid or expired Firebase ID token" });
    return;
  }

  const parsed = buildPatternsInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid input: " + parsed.error.message });
    return;
  }

  const { rangeDays, language } = parsed.data;

  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - rangeDays);

    const sessionsSnap = await firestore
      .collection("sessions")
      .where("uid", "==", uid)
      .where("startedAt", ">=", cutoff)
      .orderBy("startedAt", "asc")
      .get();

    if (sessionsSnap.empty) {
      res.status(404).json({ message: "No sessions found in the given range" });
      return;
    }

    const topicCounts: Record<string, number> = {};
    const needsCounts: Record<string, number> = {};
    const peaks: number[] = [];

    sessionsSnap.docs.forEach((doc) => {
      const data = doc.data();
      const derived = data.derived || {};

      if (derived.topicTags && Array.isArray(derived.topicTags)) {
        derived.topicTags.forEach((tag: string) => {
          topicCounts[tag] = (topicCounts[tag] || 0) + 1;
        });
      }

      if (derived.needs) {
        const need = typeof derived.needs === "string" ? derived.needs : String(derived.needs);
        needsCounts[need] = (needsCounts[need] || 0) + 1;
      }

      if (data.peakLevel != null) {
        peaks.push(data.peakLevel);
      }
    });

    const recurringTopics = Object.entries(topicCounts)
      .sort((a, b) => b[1] - a[1])
      .reduce((acc, [key, val]) => ({ ...acc, [key]: val }), {} as Record<string, number>);

    const recurringNeeds = Object.entries(needsCounts)
      .sort((a, b) => b[1] - a[1])
      .reduce((acc, [key, val]) => ({ ...acc, [key]: val }), {} as Record<string, number>);

    let avgPeakTrend: "up" | "down" | "flat" = "flat";
    if (peaks.length >= 2) {
      const mid = Math.floor(peaks.length / 2);
      const firstHalf = peaks.slice(0, mid);
      const secondHalf = peaks.slice(mid);
      const avgFirst = firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length;
      const avgSecond = secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length;
      const diff = avgSecond - avgFirst;
      if (diff > 5) avgPeakTrend = "up";
      else if (diff < -5) avgPeakTrend = "down";
      else avgPeakTrend = "flat";
    }

    const commonTriggerTags = Object.entries(topicCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([tag]) => tag);

    const patterns = {
      recurringTopics,
      recurringNeeds,
      avgPeakTrend,
      commonTriggerTags,
      rangeDays,
      language,
      sessionsAnalyzed: sessionsSnap.size,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    await firestore
      .collection("couplePatterns")
      .doc(uid)
      .set(patterns, { merge: true });

    res.json(patterns);
  } catch (err) {
    console.error("buildPatterns error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});
