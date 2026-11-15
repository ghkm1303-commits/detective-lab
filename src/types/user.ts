import type { Timestamp } from 'firebase/firestore';

export type SubscriptionStatus = 'trial' | 'free' | 'premium';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  subscriptionStatus: SubscriptionStatus;
  trialStartTime: Timestamp | null;
  trialExpiresAt: Timestamp | null;
  trialEndedSeen: boolean;
  createdAt: Timestamp;
}