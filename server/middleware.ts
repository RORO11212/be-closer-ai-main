import type { Request, Response, NextFunction } from "express";
import { verifyFirebaseToken, getFirestoreSubscription } from "./firebaseAdmin";

export interface AuthenticatedRequest extends Request {
  firebaseUid?: string;
  firebaseEmail?: string;
  subscriptionStatus?: {
    isPremium: boolean;
    trialUsed: boolean;
    planType: string;
    expiresAt: Date | null;
    platform: string | null;
    status: string;
  };
}

export function requireFirebaseAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Missing or invalid authorization header" });
  }

  const idToken = authHeader.split("Bearer ")[1];

  verifyFirebaseToken(idToken)
    .then((decoded) => {
      if (!decoded) {
        return res.status(401).json({ message: "Invalid or expired Firebase token" });
      }

      req.firebaseUid = decoded.uid;
      req.firebaseEmail = decoded.email;
      next();
    })
    .catch((err) => {
      console.error("Auth middleware error:", err);
      res.status(401).json({ message: "Authentication failed" });
    });
}

export function requirePremiumSubscription(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const uid = req.firebaseUid;

  if (!uid) {
    return res.status(401).json({ message: "Authentication required" });
  }

  getFirestoreSubscription(uid)
    .then((subscription) => {
      if (!subscription) {
        return res.status(403).json({
          message: "Subscription not found",
          code: "SUBSCRIPTION_NOT_FOUND",
        });
      }

      req.subscriptionStatus = subscription;

      if (!subscription.isPremium) {
        return res.status(403).json({
          message: "Premium subscription required",
          code: "PREMIUM_REQUIRED",
          subscription: {
            status: subscription.status,
            planType: subscription.planType,
            expiresAt: subscription.expiresAt?.toISOString() || null,
          },
        });
      }

      next();
    })
    .catch((err) => {
      console.error("Subscription check error:", err);
      res.status(500).json({ message: "Failed to verify subscription" });
    });
}

export function requireSessionOwnership(uidSource: "body" | "params" | "query", uidField: string = "uid") {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const firebaseUid = req.firebaseUid;
    if (!firebaseUid) {
      return res.status(401).json({ message: "Authentication required" });
    }

    let requestUid: string | undefined;
    if (uidSource === "body") {
      requestUid = req.body[uidField] as string | undefined;
    } else if (uidSource === "params") {
      requestUid = req.params[uidField] as string | undefined;
    } else {
      const queryVal = req.query[uidField];
      requestUid = (Array.isArray(queryVal) ? String(queryVal[0]) : queryVal ? String(queryVal) : undefined);
    }

    if (requestUid && requestUid !== firebaseUid) {
      return res.status(403).json({ message: "Access denied: session does not belong to this user" });
    }

    if (!requestUid) {
      if (uidSource === "body") {
        req.body[uidField] = firebaseUid;
      }
    }

    next();
  };
}
