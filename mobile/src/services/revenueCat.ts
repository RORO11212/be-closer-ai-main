import Purchases, {
  type PurchasesPackage,
  type CustomerInfo,
  type PurchasesEntitlementInfo,
  LOG_LEVEL,
} from 'react-native-purchases';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SubscriptionInfo, SubscriptionPlatform } from '../firestore/schema';
import { Timestamp } from 'firebase/firestore';

const ENTITLEMENT_ID = 'premium';
const CACHE_KEY = '@becloser_subscription_cache';
const RC_IOS_KEY = '__RC_IOS_API_KEY__';
const RC_ANDROID_KEY = '__RC_ANDROID_API_KEY__';

export interface SubscriptionProduct {
  identifier: string;
  title: string;
  description: string;
  priceString: string;
  price: number;
  currencyCode: string;
  introPrice?: {
    priceString: string;
    price: number;
    period: string;
    periodUnit: string;
    periodNumberOfUnits: number;
  } | null;
  rcPackage: PurchasesPackage;
}

export interface SubscriptionState {
  isPremium: boolean;
  trialUsed: boolean;
  planType: 'free' | 'trial' | 'monthly';
  expiresAt: Date | null;
  platform: SubscriptionPlatform;
  isTrialActive: boolean;
  trialDaysRemaining: number;
  isGracePeriod: boolean;
}

let initialized = false;

export async function initRevenueCat(appUserId: string): Promise<void> {
  if (initialized) return;

  const apiKey = Platform.OS === 'ios' ? RC_IOS_KEY : RC_ANDROID_KEY;

  if (apiKey.startsWith('__')) {
    console.warn('RevenueCat API keys not configured. Subscription features will be unavailable.');
    return;
  }

  try {
    Purchases.setLogLevel(LOG_LEVEL.WARNING);
    await Purchases.configure({
      apiKey,
      appUserID: appUserId,
    });
    initialized = true;
  } catch (err) {
    console.error('RevenueCat initialization failed:', err);
  }
}

export async function identifyUser(appUserId: string): Promise<void> {
  if (!initialized) return;
  try {
    await Purchases.logIn(appUserId);
  } catch (err) {
    console.error('RevenueCat identify failed:', err);
  }
}

export async function logoutUser(): Promise<void> {
  if (!initialized) return;
  try {
    await Purchases.logOut();
  } catch (err) {
    console.error('RevenueCat logout failed:', err);
  }
}

export async function getOfferings(): Promise<SubscriptionProduct[]> {
  if (!initialized) return [];

  try {
    const offerings = await Purchases.getOfferings();
    const currentOffering = offerings.current;

    if (!currentOffering || !currentOffering.availablePackages) {
      return [];
    }

    return currentOffering.availablePackages.map((pkg) => {
      const product = pkg.product;
      return {
        identifier: product.identifier,
        title: product.title,
        description: product.description,
        priceString: product.priceString,
        price: product.price,
        currencyCode: product.currencyCode,
        introPrice: product.introPrice
          ? {
              priceString: product.introPrice.priceString,
              price: product.introPrice.price,
              period: product.introPrice.period,
              periodUnit: product.introPrice.periodUnit,
              periodNumberOfUnits: product.introPrice.periodNumberOfUnits,
            }
          : null,
        rcPackage: pkg,
      };
    });
  } catch (err) {
    console.error('Failed to get offerings:', err);
    return [];
  }
}

export async function purchasePackage(product: SubscriptionProduct): Promise<SubscriptionState> {
  if (!initialized) {
    throw new Error('RevenueCat not initialized');
  }

  try {
    const { customerInfo } = await Purchases.purchasePackage(product.rcPackage);
    const state = parseCustomerInfo(customerInfo);
    await cacheSubscriptionState(state);
    return state;
  } catch (err: any) {
    if (err.userCancelled) {
      throw new Error('PURCHASE_CANCELLED');
    }
    throw err;
  }
}

export async function restorePurchases(): Promise<SubscriptionState> {
  if (!initialized) {
    throw new Error('RevenueCat not initialized');
  }

  try {
    const customerInfo = await Purchases.restorePurchases();
    const state = parseCustomerInfo(customerInfo);
    await cacheSubscriptionState(state);
    return state;
  } catch (err) {
    console.error('Restore purchases failed:', err);
    throw err;
  }
}

export async function getCustomerInfo(): Promise<SubscriptionState> {
  if (!initialized) {
    const cached = await getCachedSubscriptionState();
    return cached || getDefaultState();
  }

  try {
    const customerInfo = await Purchases.getCustomerInfo();
    const state = parseCustomerInfo(customerInfo);
    await cacheSubscriptionState(state);
    return state;
  } catch (err) {
    console.error('Get customer info failed:', err);
    const cached = await getCachedSubscriptionState();
    return cached || getDefaultState();
  }
}

export async function checkTrialEligibility(): Promise<boolean> {
  if (!initialized) return true;

  try {
    const customerInfo = await Purchases.getCustomerInfo();
    const entitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];

    if (!entitlement) {
      const allEntitlements = customerInfo.entitlements.all[ENTITLEMENT_ID];
      if (allEntitlements) {
        return false;
      }
      return true;
    }

    return false;
  } catch (err) {
    console.error('Trial eligibility check failed:', err);
    return true;
  }
}

function parseCustomerInfo(info: CustomerInfo): SubscriptionState {
  const entitlement = info.entitlements.active[ENTITLEMENT_ID];
  const platform: SubscriptionPlatform = Platform.OS === 'ios' ? 'ios' : 'android';

  if (!entitlement) {
    const allEntitlement = info.entitlements.all[ENTITLEMENT_ID];
    return {
      isPremium: false,
      trialUsed: !!allEntitlement,
      planType: 'free',
      expiresAt: null,
      platform,
      isTrialActive: false,
      trialDaysRemaining: 0,
      isGracePeriod: false,
    };
  }

  const expiresAt = entitlement.expirationDate
    ? new Date(entitlement.expirationDate)
    : null;

  const periodType = entitlement.periodType;
  const isTrial = periodType === 'TRIAL';
  const isGracePeriod = entitlement.billingIssueDetectedAt != null;

  let trialDaysRemaining = 0;
  if (isTrial && expiresAt) {
    const now = new Date();
    const diffMs = expiresAt.getTime() - now.getTime();
    trialDaysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  }

  return {
    isPremium: true,
    trialUsed: true,
    planType: isTrial ? 'trial' : 'monthly',
    expiresAt,
    platform,
    isTrialActive: isTrial,
    trialDaysRemaining,
    isGracePeriod,
  };
}

export function subscriptionStateToFirestore(state: SubscriptionState): SubscriptionInfo {
  return {
    status: state.isPremium ? 'premium' : 'free',
    isPremium: state.isPremium,
    trialUsed: state.trialUsed,
    planType: state.planType,
    expiresAt: state.expiresAt ? Timestamp.fromDate(state.expiresAt) : null,
    platform: state.platform,
  };
}

async function cacheSubscriptionState(state: SubscriptionState): Promise<void> {
  try {
    const serializable = {
      ...state,
      expiresAt: state.expiresAt?.toISOString() || null,
      cachedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(serializable));
  } catch (err) {
    console.error('Failed to cache subscription state:', err);
  }
}

async function getCachedSubscriptionState(): Promise<SubscriptionState | null> {
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (!cached) return null;

    const parsed = JSON.parse(cached);

    const cachedAt = new Date(parsed.cachedAt);
    const cacheAgeHours = (Date.now() - cachedAt.getTime()) / (1000 * 60 * 60);
    if (cacheAgeHours > 24) {
      await AsyncStorage.removeItem(CACHE_KEY);
      return null;
    }

    return {
      ...parsed,
      expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
    };
  } catch (err) {
    console.error('Failed to read cached subscription:', err);
    return null;
  }
}

export async function clearSubscriptionCache(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch {}
}

function getDefaultState(): SubscriptionState {
  return {
    isPremium: false,
    trialUsed: false,
    planType: 'free',
    expiresAt: null,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    isTrialActive: false,
    trialDaysRemaining: 0,
    isGracePeriod: false,
  };
}

export function addCustomerInfoUpdateListener(
  callback: (info: CustomerInfo) => void
): () => void {
  if (!initialized) return () => {};

  const listener = Purchases.addCustomerInfoUpdateListener(callback);
  return () => {
    listener.remove();
  };
}
