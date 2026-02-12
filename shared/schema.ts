import { pgTable, text, serial, integer, boolean, timestamp, jsonb, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  subscriptionStatus: text("subscription_status").default("free").notNull(),
});

export const coupleProfiles = pgTable("couple_profiles", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  partnerName1: text("partner_name_1").notNull(),
  partnerName2: text("partner_name_2").notNull(),
  gender1: text("gender_1"),
  gender2: text("gender_2"),
  conflictSensitivity: text("conflict_sensitivity").default("medium"),
  communicationStyleTags: jsonb("communication_style_tags").$type<string[]>(),
  relationshipDuration: text("relationship_duration"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  uid: text("uid"),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  decibelMax: integer("decibel_max").default(0),
  decibelAvg: integer("decibel_avg").default(0),
  avgLevel: real("avg_level"),
  peakLevel: real("peak_level"),
  timeInHigh: integer("time_in_high").default(0),
  timeInDangerous: integer("time_in_dangerous").default(0),
  breakCount: integer("break_count").default(0),
  language: text("language").default("en"),
  lastStepId: text("last_step_id"),
  answers: jsonb("answers").$type<Array<{ stepId: string; question: string; answer: string }>>(),
  status: text("status").default("active").notNull(),
});

export const conflictLogs = pgTable("conflict_logs", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  stepId: text("step_id").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  aiAnalysis: text("ai_analysis").notNull(),
  actionableTips: jsonb("actionable_tips"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const guidanceReports = pgTable("guidance_reports", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  uid: text("uid").notNull(),
  mode: text("mode").notNull(),
  language: text("language").notNull(),
  guidance: jsonb("guidance").$type<GuidanceOutput>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertCoupleProfileSchema = createInsertSchema(coupleProfiles).omit({ id: true, createdAt: true });
export const insertSessionSchema = createInsertSchema(sessions).omit({ id: true, startTime: true, endTime: true, decibelMax: true, decibelAvg: true, status: true });
export const insertLogSchema = createInsertSchema(conflictLogs).omit({ id: true, timestamp: true });
export const insertReportSchema = createInsertSchema(reports).omit({ id: true, createdAt: true });
export const insertGuidanceReportSchema = createInsertSchema(guidanceReports).omit({ id: true, createdAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type CoupleProfile = typeof coupleProfiles.$inferSelect;
export type InsertCoupleProfile = z.infer<typeof insertCoupleProfileSchema>;
export type Session = typeof sessions.$inferSelect;
export type ConflictLog = typeof conflictLogs.$inferSelect;
export type Report = typeof reports.$inferSelect;
export type GuidanceReport = typeof guidanceReports.$inferSelect;

export interface GuidanceOutput {
  title: string;
  situation_summary: string;
  what_to_do_now: Array<{ step: string; reason: string }>;
  questions_to_ask_next: string[];
  micro_script: string;
  repair_suggestion: string;
  risk_flag: "none" | "high";
  language: "he" | "en";
}

export const guidanceOutputSchema = z.object({
  title: z.string(),
  situation_summary: z.string(),
  what_to_do_now: z.array(z.object({ step: z.string(), reason: z.string() })),
  questions_to_ask_next: z.array(z.string()),
  micro_script: z.string(),
  repair_suggestion: z.string(),
  risk_flag: z.enum(["none", "high"]),
  language: z.enum(["he", "en"]),
});

export const aiGuidanceInputSchema = z.object({
  sessionId: z.number(),
  mode: z.enum(["live_guidance", "end_report"]),
  language: z.enum(["he", "en"]),
  uid: z.string(),
});
