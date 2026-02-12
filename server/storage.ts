import { 
  users, sessions, conflictLogs, reports, coupleProfiles, guidanceReports,
  type User, type InsertUser, type Session, type ConflictLog, type Report,
  type CoupleProfile, type InsertCoupleProfile, type GuidanceReport
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, avg, max, count, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserSubscription(id: number, status: string): Promise<User>;

  getCoupleProfile(uid: string): Promise<CoupleProfile | undefined>;
  upsertCoupleProfile(profile: InsertCoupleProfile): Promise<CoupleProfile>;

  createSession(session: { userId: number; uid?: string; language?: string }): Promise<Session>;
  getSession(id: number): Promise<Session | undefined>;
  updateSession(id: number, updates: Partial<Session>): Promise<Session>;
  getSessionsByUser(userId: number): Promise<Session[]>;
  getSessionsByUid(uid: string): Promise<Session[]>;

  createLog(log: any): Promise<ConflictLog>;
  getLogsBySession(sessionId: number): Promise<ConflictLog[]>;

  createReport(report: any): Promise<Report>;
  getReportBySession(sessionId: number): Promise<Report | undefined>;

  createGuidanceReport(report: { sessionId: number; uid: string; mode: string; language: string; guidance: any }): Promise<GuidanceReport>;
  getGuidanceReportsBySession(sessionId: number): Promise<GuidanceReport[]>;

  getSessionStats(uid: string): Promise<{
    sessionCount: number;
    avgDecibel: number;
    lastSessionDate: string | null;
    avgPeak: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async updateUserSubscription(id: number, status: string): Promise<User> {
    const [updated] = await db.update(users)
      .set({ subscriptionStatus: status })
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async getCoupleProfile(uid: string): Promise<CoupleProfile | undefined> {
    const [profile] = await db.select().from(coupleProfiles).where(eq(coupleProfiles.uid, uid));
    return profile;
  }

  async upsertCoupleProfile(profile: InsertCoupleProfile): Promise<CoupleProfile> {
    const existing = await this.getCoupleProfile(profile.uid);
    if (existing) {
      const [updated] = await db.update(coupleProfiles)
        .set(profile)
        .where(eq(coupleProfiles.uid, profile.uid))
        .returning();
      return updated;
    }
    const [created] = await db.insert(coupleProfiles).values(profile).returning();
    return created;
  }

  async createSession(session: { userId: number; uid?: string; language?: string }): Promise<Session> {
    const [newSession] = await db.insert(sessions).values(session).returning();
    return newSession;
  }

  async getSession(id: number): Promise<Session | undefined> {
    const [session] = await db.select().from(sessions).where(eq(sessions.id, id));
    return session;
  }

  async updateSession(id: number, updates: Partial<Session>): Promise<Session> {
    const [updated] = await db.update(sessions)
      .set(updates)
      .where(eq(sessions.id, id))
      .returning();
    return updated;
  }

  async getSessionsByUser(userId: number): Promise<Session[]> {
    return db.select().from(sessions)
      .where(eq(sessions.userId, userId))
      .orderBy(desc(sessions.startTime));
  }

  async getSessionsByUid(uid: string): Promise<Session[]> {
    return db.select().from(sessions)
      .where(eq(sessions.uid!, uid))
      .orderBy(desc(sessions.startTime));
  }

  async createLog(log: any): Promise<ConflictLog> {
    const [newLog] = await db.insert(conflictLogs).values(log).returning();
    return newLog;
  }

  async getLogsBySession(sessionId: number): Promise<ConflictLog[]> {
    return db.select().from(conflictLogs).where(eq(conflictLogs.sessionId, sessionId));
  }

  async createReport(report: any): Promise<Report> {
    const [newReport] = await db.insert(reports).values(report).returning();
    return newReport;
  }

  async getReportBySession(sessionId: number): Promise<Report | undefined> {
    const [report] = await db.select().from(reports).where(eq(reports.sessionId, sessionId));
    return report;
  }

  async createGuidanceReport(report: { sessionId: number; uid: string; mode: string; language: string; guidance: any }): Promise<GuidanceReport> {
    const [newReport] = await db.insert(guidanceReports).values(report).returning();
    return newReport;
  }

  async getGuidanceReportsBySession(sessionId: number): Promise<GuidanceReport[]> {
    return db.select().from(guidanceReports)
      .where(eq(guidanceReports.sessionId, sessionId))
      .orderBy(desc(guidanceReports.createdAt));
  }
  async getSessionStats(uid: string): Promise<{
    sessionCount: number;
    avgDecibel: number;
    lastSessionDate: string | null;
    avgPeak: number;
  }> {
    const result = await db.select({
      sessionCount: count(),
      avgDecibel: avg(sessions.decibelAvg),
      lastSessionDate: max(sessions.startTime),
      avgPeak: avg(sessions.peakLevel),
    }).from(sessions).where(eq(sessions.uid!, uid));

    const row = result[0];
    return {
      sessionCount: Number(row?.sessionCount ?? 0),
      avgDecibel: Math.round(Number(row?.avgDecibel ?? 0)),
      lastSessionDate: row?.lastSessionDate ? new Date(row.lastSessionDate).toISOString() : null,
      avgPeak: Math.round(Number(row?.avgPeak ?? 0)),
    };
  }
}

export const storage = new DatabaseStorage();
