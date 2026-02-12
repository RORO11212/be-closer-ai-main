import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  Timestamp,
  arrayUnion,
  arrayRemove,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  COLLECTIONS,
  type UserDoc,
  type CoupleDoc,
  type SessionDoc,
  type SessionSetup,
  type ReportDoc,
  type ContentConfigDoc,
  type TherapistInviteDoc,
  type SharedSummaryDoc,
  type TherapistDoc,
  type PatternDoc,
  type FeedbackDoc,
  type KnowledgeQuestionDoc,
  type KnowledgeCategory,
  type GuidancePayload,
  type Language,
  type GuidanceMode,
  type SessionAnswer,
  type LinkedTherapist,
  type TherapistPermissions,
  type Level1Payload,
  type Level2Payload,
  type ShareLevel,
} from './schema';

const now = () => serverTimestamp() as unknown as Timestamp;

function normalizeTimestamp(val: any): Timestamp | undefined {
  if (!val) return undefined;
  if (val instanceof Timestamp) return val;
  if (val?.toDate) return val;
  if (typeof val === 'string') {
    const d = new Date(val);
    if (!isNaN(d.getTime())) return Timestamp.fromDate(d);
  }
  if (typeof val === 'number') return Timestamp.fromMillis(val);
  return undefined;
}

export async function getUser(uid: string): Promise<UserDoc | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.users, uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  if (data.name && !data.displayName) {
    data.displayName = data.name;
  }
  if (data.createdAt) data.createdAt = normalizeTimestamp(data.createdAt);
  if (data.updatedAt) data.updatedAt = normalizeTimestamp(data.updatedAt);
  return data as UserDoc;
}

export async function upsertUser(uid: string, patch: Partial<UserDoc>): Promise<void> {
  const ref = doc(db, COLLECTIONS.users, uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, { ...patch, updatedAt: now() });
  } else {
    const full: UserDoc = {
      email: patch.email || '',
      displayName: patch.displayName,
      language: patch.language || 'en',
      onboardingCompleted: patch.onboardingCompleted ?? false,
      subscription: patch.subscription ?? { status: 'free' },
      createdAt: now(),
      updatedAt: now(),
      ...patch,
    } as UserDoc;
    await setDoc(ref, full);
  }
}

export async function getCouple(uid: string): Promise<CoupleDoc | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.couples, uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  if (data.partnerAName && !data.partnerA) {
    data.partnerA = { name: data.partnerAName, gender: data.partnerAGender || 'prefer_not' };
    data.partnerB = { name: data.partnerBName, gender: data.partnerBGender || 'prefer_not' };
  }
  if (data.createdAt) data.createdAt = normalizeTimestamp(data.createdAt);
  if (data.updatedAt) data.updatedAt = normalizeTimestamp(data.updatedAt);
  return data as CoupleDoc;
}

export async function upsertCouple(uid: string, patch: Partial<CoupleDoc>): Promise<void> {
  const ref = doc(db, COLLECTIONS.couples, uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, { ...patch, updatedAt: now() });
  } else {
    const full: CoupleDoc = {
      partnerA: patch.partnerA || { name: '', gender: 'prefer_not' },
      partnerB: patch.partnerB || { name: '', gender: 'prefer_not' },
      createdAt: now(),
      updatedAt: now(),
      ...patch,
    } as CoupleDoc;
    await setDoc(ref, full);
  }
}

export async function createSession(
  uid: string,
  language: Language,
  setup?: SessionSetup
): Promise<string> {
  const sessionRef = doc(collection(db, COLLECTIONS.sessions));
  const sessionData: Record<string, any> = {
    uid,
    language,
    startedAt: now(),
    endedAt: null,
    heatState: 'calm',
    avgLevel: 0,
    peakLevel: 0,
    timeInHigh: 0,
    timeInDangerous: 0,
    breakCount: 0,
    lastStepId: null,
    answers: [],
    createdAt: now(),
    updatedAt: now(),
  };
  if (setup) {
    sessionData.setup = setup;
    sessionData.derived = {
      topicTags: setup.topicIds,
      needs: setup.needIds,
      triggers: setup.triggerIds,
      closureQuality: 'none',
    };
  }
  await setDoc(sessionRef, sessionData);
  return sessionRef.id;
}

export async function updateSession(
  sessionId: string,
  patch: Partial<SessionDoc>
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.sessions, sessionId), {
    ...patch,
    updatedAt: now(),
  });
}

export async function appendSessionAnswer(
  sessionId: string,
  answer: SessionAnswer
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.sessions, sessionId), {
    answers: arrayUnion(answer),
    lastStepId: answer.stepId,
    updatedAt: now(),
  });
}

export async function endSession(
  sessionId: string,
  metrics: {
    avgLevel: number;
    peakLevel: number;
    timeInHigh?: number;
    timeInDangerous?: number;
    durationSeconds?: number;
  }
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.sessions, sessionId), {
    ...metrics,
    endedAt: now(),
    updatedAt: now(),
  });
}

export async function getSession(sessionId: string): Promise<SessionDoc | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.sessions, sessionId));
  if (!snap.exists()) return null;
  return snap.data() as SessionDoc;
}

export async function listSessionsByUser(
  uid: string,
  maxResults: number = 50
): Promise<Array<SessionDoc & { id: string }>> {
  const q = query(
    collection(db, COLLECTIONS.sessions),
    where('uid', '==', uid),
    orderBy('startedAt', 'desc'),
    limit(maxResults)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as SessionDoc & { id: string }));
}

export async function deleteSessionsByUser(uid: string): Promise<void> {
  const q = query(
    collection(db, COLLECTIONS.sessions),
    where('uid', '==', uid)
  );
  const snapshot = await getDocs(q);
  await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
}

export async function deleteReportsByUser(uid: string): Promise<void> {
  const q = query(
    collection(db, COLLECTIONS.reports),
    where('uid', '==', uid)
  );
  const snapshot = await getDocs(q);
  await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
}

export async function deleteCouple(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.couples, uid));
  } catch {}
}

export async function deletePatterns(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.couplePatterns, uid));
  } catch {}
}

export async function deleteUserDoc(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.users, uid));
  } catch {}
}

export async function deleteSharedSummariesByUser(uid: string): Promise<void> {
  const q = query(
    collection(db, COLLECTIONS.sharedSummaries),
    where('uid', '==', uid)
  );
  const snapshot = await getDocs(q);
  await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
}

export async function deleteTherapistInvitesByUser(uid: string): Promise<void> {
  const q = query(
    collection(db, COLLECTIONS.therapistInvites),
    where('uid', '==', uid)
  );
  const snapshot = await getDocs(q);
  await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
}

export async function deleteAllUserData(uid: string): Promise<void> {
  await Promise.all([
    deleteSessionsByUser(uid),
    deleteReportsByUser(uid),
    deleteCouple(uid),
    deletePatterns(uid),
    deleteSharedSummariesByUser(uid),
    deleteTherapistInvitesByUser(uid),
    deleteUserDoc(uid),
  ]);
}

export async function saveReport(
  uid: string,
  sessionId: string,
  mode: GuidanceMode,
  language: Language,
  payload: GuidancePayload
): Promise<string> {
  const reportData: Record<string, any> = {
    uid,
    sessionId,
    mode,
    language,
    payload,
    createdAt: now(),
  };
  const ref = await addDoc(collection(db, COLLECTIONS.reports), reportData);
  return ref.id;
}

export async function getReportBySession(
  sessionId: string,
  uid: string
): Promise<(ReportDoc & { id: string }) | null> {
  const q = query(
    collection(db, COLLECTIONS.reports),
    where('sessionId', '==', sessionId),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(1)
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  const d = snapshot.docs[0];
  return { id: d.id, ...d.data() } as ReportDoc & { id: string };
}

export async function listReportsByUser(
  uid: string,
  maxResults: number = 50
): Promise<Array<ReportDoc & { id: string }>> {
  const q = query(
    collection(db, COLLECTIONS.reports),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(maxResults)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as ReportDoc & { id: string }));
}

export async function getLatestContentConfig(
  docId: string
): Promise<ContentConfigDoc | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.contentConfigs, docId));
  if (!snap.exists()) return null;
  return snap.data() as ContentConfigDoc;
}

export async function getPatterns(uid: string): Promise<PatternDoc | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.couplePatterns, uid));
  if (!snap.exists()) return null;
  return snap.data() as PatternDoc;
}

export async function upsertPatterns(uid: string, patch: Partial<PatternDoc>): Promise<void> {
  const ref = doc(db, COLLECTIONS.couplePatterns, uid);
  await setDoc(ref, { ...patch, uid, updatedAt: now() }, { merge: true });
}

export async function sendTherapistInvite(
  uid: string,
  therapistEmail: string
): Promise<string> {
  const expiresAt = Timestamp.fromDate(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  );
  const inviteData: Record<string, any> = {
    uid,
    therapistEmail: therapistEmail.toLowerCase().trim(),
    status: 'pending',
    createdAt: now(),
    expiresAt,
  };
  const ref = await addDoc(collection(db, COLLECTIONS.therapistInvites), inviteData);

  await updateDoc(doc(db, COLLECTIONS.couples, uid), {
    'linkedTherapist.therapistEmail': therapistEmail.toLowerCase().trim(),
    'linkedTherapist.therapistId': null,
    'linkedTherapist.status': 'pending',
    'linkedTherapist.permissions': { shareLevel: 1, allowTherapistNotes: false },
    'linkedTherapist.invitedAt': now(),
    updatedAt: now(),
  });

  return ref.id;
}

export async function cancelTherapistInvite(uid: string): Promise<void> {
  const q = query(
    collection(db, COLLECTIONS.therapistInvites),
    where('uid', '==', uid),
    where('status', '==', 'pending')
  );
  const snapshot = await getDocs(q);
  await Promise.all(snapshot.docs.map((d) => updateDoc(d.ref, { status: 'expired' })));

  await updateDoc(doc(db, COLLECTIONS.couples, uid), {
    'linkedTherapist.status': 'none',
    'linkedTherapist.therapistEmail': null,
    'linkedTherapist.therapistId': null,
    updatedAt: now(),
  });
}

export async function linkTherapist(
  uid: string,
  therapistId: string,
  therapistEmail: string
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.couples, uid), {
    'linkedTherapist.therapistId': therapistId,
    'linkedTherapist.therapistEmail': therapistEmail,
    'linkedTherapist.status': 'linked',
    'linkedTherapist.linkedAt': now(),
    updatedAt: now(),
  });

  const therapistRef = doc(db, COLLECTIONS.therapists, therapistId);
  const therapistSnap = await getDoc(therapistRef);
  if (therapistSnap.exists()) {
    await updateDoc(therapistRef, {
      linkedCouples: arrayUnion(uid),
    });
  }
}

export async function revokeTherapist(uid: string): Promise<void> {
  const coupleSnap = await getDoc(doc(db, COLLECTIONS.couples, uid));
  const coupleData = coupleSnap.data() as CoupleDoc | undefined;
  const therapistId = coupleData?.linkedTherapist?.therapistId;

  await updateDoc(doc(db, COLLECTIONS.couples, uid), {
    'linkedTherapist.status': 'revoked',
    'linkedTherapist.revokedAt': now(),
    updatedAt: now(),
  });

  if (therapistId) {
    const therapistRef = doc(db, COLLECTIONS.therapists, therapistId);
    const therapistSnap = await getDoc(therapistRef);
    if (therapistSnap.exists()) {
      await updateDoc(therapistRef, {
        linkedCouples: arrayRemove(uid),
      });
    }
  }
}

export async function updateTherapistPermissions(
  uid: string,
  permissions: Partial<TherapistPermissions>
): Promise<void> {
  const updates: Record<string, any> = { updatedAt: now() };
  if (permissions.shareLevel !== undefined) {
    updates['linkedTherapist.permissions.shareLevel'] = permissions.shareLevel;
  }
  if (permissions.allowTherapistNotes !== undefined) {
    updates['linkedTherapist.permissions.allowTherapistNotes'] = permissions.allowTherapistNotes;
  }
  await updateDoc(doc(db, COLLECTIONS.couples, uid), updates);
}

export async function createSharedSummary(
  data: Omit<SharedSummaryDoc, 'createdAt'>
): Promise<string> {
  const shareData: Record<string, any> = {
    ...data,
    createdAt: now(),
  };
  const ref = await addDoc(collection(db, COLLECTIONS.sharedSummaries), shareData);
  return ref.id;
}

export async function listSharedSummariesByUser(
  uid: string,
  maxResults: number = 50
): Promise<Array<SharedSummaryDoc & { id: string }>> {
  const q = query(
    collection(db, COLLECTIONS.sharedSummaries),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(maxResults)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as SharedSummaryDoc & { id: string }));
}

export async function listSharedSummariesForTherapist(
  therapistId: string,
  maxResults: number = 100
): Promise<Array<SharedSummaryDoc & { id: string }>> {
  const q = query(
    collection(db, COLLECTIONS.sharedSummaries),
    where('therapistId', '==', therapistId),
    orderBy('createdAt', 'desc'),
    limit(maxResults)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as SharedSummaryDoc & { id: string }));
}

export async function getTherapist(therapistId: string): Promise<TherapistDoc | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.therapists, therapistId));
  if (!snap.exists()) return null;
  return snap.data() as TherapistDoc;
}

export async function getTherapistByEmail(email: string): Promise<(TherapistDoc & { id: string }) | null> {
  const q = query(
    collection(db, COLLECTIONS.therapists),
    where('email', '==', email.toLowerCase().trim()),
    limit(1)
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  const d = snapshot.docs[0];
  return { id: d.id, ...d.data() } as TherapistDoc & { id: string };
}

export async function getPendingInvitesForTherapist(
  therapistEmail: string
): Promise<Array<TherapistInviteDoc & { id: string }>> {
  const q = query(
    collection(db, COLLECTIONS.therapistInvites),
    where('therapistEmail', '==', therapistEmail.toLowerCase().trim()),
    where('status', '==', 'pending')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as TherapistInviteDoc & { id: string }));
}

export async function acceptInvite(inviteId: string): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.therapistInvites, inviteId), {
    status: 'accepted',
  });
}

export function computeHeatSummary(avgLevel: number): 'low' | 'medium' | 'high' {
  if (avgLevel < 35) return 'low';
  if (avgLevel < 55) return 'medium';
  return 'high';
}

export async function updateSessionSetup(
  sessionId: string,
  setup: SessionSetup
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.sessions, sessionId), {
    setup,
    'derived.topicTags': setup.topicIds,
    'derived.needs': setup.needIds,
    'derived.triggers': setup.triggerIds,
    updatedAt: now(),
  });
}

export function buildLevel1Payload(
  session: SessionDoc,
  language: Language
): Level1Payload {
  const derived = session.derived;
  const topic = derived?.topicTags?.join(', ') || (language === 'he' ? 'לא צוין' : 'Not specified');
  const needs = derived?.needs || [];
  const triggers = derived?.triggers || [];
  const closure = derived?.closureQuality || 'none';
  const avgDb = session.avgLevel || 0;
  const peakDb = session.peakLevel || 0;
  const heatSummary = computeHeatSummary(avgDb);

  let cleanSummaryText: string;
  if (language === 'he') {
    const topicPart = topic !== 'לא צוין' ? `עלו נושאים סביב ${topic}.` : 'לא צוין נושא ספציפי.';
    const heatPart = heatSummary === 'high'
      ? 'הייתה עלייה משמעותית בעומס רגשי.'
      : heatSummary === 'medium'
      ? 'הייתה עלייה מתונה בעומס רגשי.'
      : 'העומס הרגשי היה נמוך.';
    const needsPart = needs.length > 0
      ? `הצורך המרכזי שחזר: ${needs.join(', ')}.`
      : '';
    const triggersPart = triggers.length > 0
      ? `טריגרים: ${triggers.join(', ')}.`
      : '';
    const closurePart = closure === 'good'
      ? 'סגירה: טובה.'
      : closure === 'partial'
      ? 'סגירה: חלקית.'
      : 'סגירה: לא הושלמה.';
    cleanSummaryText = [topicPart, heatPart, needsPart, triggersPart, closurePart].filter(Boolean).join(' ');
  } else {
    const topicPart = topic !== 'Not specified' ? `Topics around ${topic} came up.` : 'No specific topic was noted.';
    const heatPart = heatSummary === 'high'
      ? 'Emotional load increased significantly.'
      : heatSummary === 'medium'
      ? 'Emotional load increased moderately.'
      : 'Emotional load remained low.';
    const needsPart = needs.length > 0
      ? `Recurring need: ${needs.join(', ')}.`
      : '';
    const triggersPart = triggers.length > 0
      ? `Triggers: ${triggers.join(', ')}.`
      : '';
    const closurePart = closure === 'good'
      ? 'Closure: good.'
      : closure === 'partial'
      ? 'Closure: partial.'
      : 'Closure: none.';
    cleanSummaryText = [topicPart, heatPart, needsPart, triggersPart, closurePart].filter(Boolean).join(' ');
  }

  return {
    topic,
    avgDb,
    peakDb,
    heatSummary,
    needs,
    triggers,
    closure,
    cleanSummaryText,
  };
}

export async function listKnowledgeQuestions(params?: {
  category?: KnowledgeCategory;
}): Promise<Array<KnowledgeQuestionDoc & { id: string }>> {
  const constraints: any[] = [];
  if (params?.category) {
    constraints.push(where('category', '==', params.category));
  }
  constraints.push(orderBy('order', 'asc'));

  const q = query(collection(db, COLLECTIONS.knowledgeQuestions), ...constraints);
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as KnowledgeQuestionDoc & { id: string }));
}

export async function getKnowledgeQuestionById(
  questionId: string
): Promise<(KnowledgeQuestionDoc & { id: string }) | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.knowledgeQuestions, questionId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as KnowledgeQuestionDoc & { id: string };
}
