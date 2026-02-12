import { create } from 'zustand';
import {
  initRevenueCat,
  identifyUser,
  logoutUser,
  getOfferings,
  purchasePackage,
  restorePurchases,
  getCustomerInfo,
  checkTrialEligibility,
  subscriptionStateToFirestore,
  clearSubscriptionCache,
  addCustomerInfoUpdateListener,
  type SubscriptionProduct,
  type SubscriptionState,
} from '../services/revenueCat';
import { upsertUser } from '../firestore/helpers';
import type { SubscriptionInfo } from '../firestore/schema';

const PREMIUM_FEATURES = [
  'full_report',
  'ai_guidance',
  'history_detail',
  'advanced_exercises',
  'insights',
  'therapist_collaboration',
  'pattern_analysis',
  'session_export',
];

const FREE_SESSION_LIMIT = 3;

interface SubscriptionStoreState {
  status: SubscriptionState | null;
  products: SubscriptionProduct[];
  isLoading: boolean;
  error: string | null;
  isTrialEligible: boolean;
  sessionCountThisPeriod: number;

  initialize: (uid: string) => Promise<void>;
  refreshStatus: () => Promise<void>;
  purchase: (product: SubscriptionProduct, uid: string) => Promise<boolean>;
  restore: (uid: string) => Promise<boolean>;
  checkTrialEligible: () => Promise<boolean>;
  loadProducts: () => Promise<void>;
  logout: () => Promise<void>;
  incrementSessionCount: () => void;

  isPremium: () => boolean;
  isTrialActive: () => boolean;
  trialDaysRemaining: () => number;
  isGracePeriod: () => boolean;
  checkEntitlement: (feature: string) => boolean;
  canStartSession: () => boolean;
  getPaywallTriggerReason: () => string | null;
}

export const useSubscriptionStore = create<SubscriptionStoreState>((set, get) => ({
  status: null,
  products: [],
  isLoading: false,
  error: null,
  isTrialEligible: true,
  sessionCountThisPeriod: 0,

  initialize: async (uid: string) => {
    set({ isLoading: true, error: null });
    try {
      await initRevenueCat(uid);
      await identifyUser(uid);

      const status = await getCustomerInfo();
      const isTrialEligible = await checkTrialEligibility();

      set({ status, isTrialEligible, isLoading: false });

      await syncSubscriptionToFirestore(uid, status);

      const removeListener = addCustomerInfoUpdateListener(async (info) => {
        const updatedStatus = await getCustomerInfo();
        set({ status: updatedStatus });
        await syncSubscriptionToFirestore(uid, updatedStatus);
      });

      (get as any).__cleanupListener = removeListener;
    } catch (err: any) {
      console.error('Subscription init failed:', err);
      set({ isLoading: false, error: err.message || 'Initialization failed' });
    }
  },

  refreshStatus: async () => {
    try {
      const status = await getCustomerInfo();
      set({ status });
    } catch (err: any) {
      console.error('Refresh status failed:', err);
    }
  },

  purchase: async (product: SubscriptionProduct, uid: string) => {
    set({ isLoading: true, error: null });
    try {
      const status = await purchasePackage(product);
      set({ status, isLoading: false, isTrialEligible: false });

      await syncSubscriptionToFirestore(uid, status);
      return true;
    } catch (err: any) {
      if (err.message === 'PURCHASE_CANCELLED') {
        set({ isLoading: false, error: null });
        return false;
      }
      console.error('Purchase failed:', err);
      set({ isLoading: false, error: err.message || 'Purchase failed' });
      return false;
    }
  },

  restore: async (uid: string) => {
    set({ isLoading: true, error: null });
    try {
      const status = await restorePurchases();
      set({ status, isLoading: false });

      await syncSubscriptionToFirestore(uid, status);
      return status.isPremium;
    } catch (err: any) {
      console.error('Restore failed:', err);
      set({ isLoading: false, error: err.message || 'Restore failed' });
      return false;
    }
  },

  checkTrialEligible: async () => {
    try {
      const eligible = await checkTrialEligibility();
      set({ isTrialEligible: eligible });
      return eligible;
    } catch {
      return true;
    }
  },

  loadProducts: async () => {
    try {
      const products = await getOfferings();
      set({ products });
    } catch (err: any) {
      console.error('Load products failed:', err);
    }
  },

  logout: async () => {
    const cleanup = (get as any).__cleanupListener;
    if (typeof cleanup === 'function') cleanup();

    await logoutUser();
    await clearSubscriptionCache();
    set({
      status: null,
      products: [],
      isTrialEligible: true,
      sessionCountThisPeriod: 0,
      error: null,
    });
  },

  incrementSessionCount: () => {
    set((s) => ({ sessionCountThisPeriod: s.sessionCountThisPeriod + 1 }));
  },

  isPremium: () => {
    return get().status?.isPremium ?? false;
  },

  isTrialActive: () => {
    return get().status?.isTrialActive ?? false;
  },

  trialDaysRemaining: () => {
    return get().status?.trialDaysRemaining ?? 0;
  },

  isGracePeriod: () => {
    return get().status?.isGracePeriod ?? false;
  },

  checkEntitlement: (feature: string) => {
    if (!PREMIUM_FEATURES.includes(feature)) return true;
    return get().isPremium();
  },

  canStartSession: () => {
    if (get().isPremium()) return true;
    return get().sessionCountThisPeriod < FREE_SESSION_LIMIT;
  },

  getPaywallTriggerReason: () => {
    if (get().isPremium()) return null;

    if (!get().canStartSession()) {
      return 'session_limit';
    }
    return null;
  },
}));

async function syncSubscriptionToFirestore(uid: string, state: SubscriptionState): Promise<void> {
  try {
    const firestoreData = subscriptionStateToFirestore(state);
    await upsertUser(uid, { subscription: firestoreData });
  } catch (err) {
    console.error('Failed to sync subscription to Firestore:', err);
  }
}
