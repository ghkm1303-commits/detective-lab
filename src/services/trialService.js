import {
  doc,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase'; // adjust to your firebase init path

export const TRIAL_DURATION_MS = 24 * 60 * 60 * 1000;
const NEW_ACCOUNT_WINDOW_MS = 60 * 60 * 1000;

const userRef = (uid) => doc(db, 'users', uid);

/**
 * Creates users/{uid} exactly once (transaction => race-safe).
 * - Brand-new account  -> status 'trial' + 24h window written to Firestore.
 * - Pre-existing account with no profile doc -> 'free' (no trial granted retroactively).
 * Safe to call on every login: it is a no-op if the doc already exists.
 */
export async function initializeUserProfile(user) {
  const ref = userRef(user.uid);
  const createdMs = user.metadata?.creationTime
    ? Date.parse(user.metadata.creationTime)
    : Date.now();
  const isNewAccount = Date.now() - createdMs < NEW_ACCOUNT_WINDOW_MS;

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists()) return;

    const base = {
      uid: user.uid,
      email: user.email ?? null,
      displayName: user.displayName ?? null,
      trialEndedSeen: false,
      createdAt: serverTimestamp(),
    };

    if (isNewAccount) {
      tx.set(ref, {
        ...base,
        subscriptionStatus: 'trial',
        trialStartTime: serverTimestamp(),
        trialExpiresAt: Timestamp.fromMillis(Date.now() + TRIAL_DURATION_MS),
      });
    } else {
      tx.set(ref, {
        ...base,
        subscriptionStatus: 'free',
        trialStartTime: null,
        trialExpiresAt: null,
      });
    }
  });
}

/**
 * Checks expiration and downgrades 'trial' -> 'free' in Firestore when over.
 * Returns the effective status.
 */
export async function verifyAndSyncTrial(profile) {
  if (profile.subscriptionStatus !== 'trial') return profile.subscriptionStatus;

  const expiresMs = profile.trialExpiresAt?.toMillis();
  if (expiresMs === undefined || Date.now() < expiresMs) return 'trial';

  try {
    await updateDoc(userRef(profile.uid), { subscriptionStatus: 'free' });
  } catch (err) {
    // Already downgraded elsewhere, or server clock not yet past expiry.
    console.warn('[trial] downgrade skipped:', err);
  }
  return 'free';
}

/** Persists that the "trial ended" modal was dismissed (works across devices). */
export async function acknowledgeTrialEnded(uid) {
  await updateDoc(userRef(uid), { trialEndedSeen: true });
}