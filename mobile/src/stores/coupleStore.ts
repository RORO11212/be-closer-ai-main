import { create } from 'zustand';
import { getCouple, upsertCouple } from '../firestore';
import type {
  CoupleDoc,
  PartnerInfo,
  RelationshipDuration,
  ConflictSensitivity,
} from '../firestore/schema';

export interface CoupleProfile {
  id: string;
  partnerA: PartnerInfo;
  partnerB: PartnerInfo;
  relationshipDuration?: RelationshipDuration;
  communicationStyleTags?: string[];
  conflictSensitivity?: ConflictSensitivity;
  onboardingCompleted: boolean;
  createdAt: string;
}

function coupleDocToProfile(uid: string, d: CoupleDoc): CoupleProfile {
  return {
    id: uid,
    partnerA: d.partnerA,
    partnerB: d.partnerB,
    relationshipDuration: d.relationshipDuration,
    communicationStyleTags: d.communicationStyleTags,
    conflictSensitivity: d.conflictSensitivity,
    onboardingCompleted: true,
    createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
  };
}

interface CoupleState {
  couple: CoupleProfile | null;
  isLoading: boolean;
  error: string | null;
  loadCouple: (userId: string) => Promise<void>;
  createCouple: (userId: string, data: {
    partnerA: PartnerInfo;
    partnerB: PartnerInfo;
    relationshipDuration?: RelationshipDuration;
    communicationStyleTags?: string[];
    conflictSensitivity?: ConflictSensitivity;
  }) => Promise<void>;
  clearError: () => void;
}

export const useCoupleStore = create<CoupleState>((set) => ({
  couple: null,
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  loadCouple: async (userId: string) => {
    set({ isLoading: true, error: null });
    try {
      const coupleDoc = await getCouple(userId);
      if (coupleDoc) {
        set({ couple: coupleDocToProfile(userId, coupleDoc), isLoading: false });
      } else {
        set({ couple: null, isLoading: false });
      }
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to load couple profile' });
    }
  },

  createCouple: async (userId: string, data) => {
    set({ isLoading: true, error: null });
    try {
      await upsertCouple(userId, {
        partnerA: data.partnerA,
        partnerB: data.partnerB,
        relationshipDuration: data.relationshipDuration,
        communicationStyleTags: data.communicationStyleTags,
        conflictSensitivity: data.conflictSensitivity,
      });

      const coupleDoc = await getCouple(userId);
      if (coupleDoc) {
        set({ couple: coupleDocToProfile(userId, coupleDoc), isLoading: false });
      }
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to create couple profile' });
      throw err;
    }
  },
}));
