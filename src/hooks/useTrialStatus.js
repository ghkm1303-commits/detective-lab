import { useCallback, useEffect, useRef, useState } from 'react';
import {
  acknowledgeTrialEnded,
  verifyAndSyncTrial,
} from '../services/trialService';

export function useTrialStatus(profile) {
  const [now, setNow] = useState(() => Date.now());
  const syncing = useRef(false);

  const status = profile?.subscriptionStatus ?? 'free';
  const expiresAtMs = profile?.trialExpiresAt?.toMillis?.() ?? null;
  const trialRunning = status === 'trial' && expiresAtMs !== null;

  // Live ticker (only while a trial is running); resyncs when tab wakes up
  useEffect(() => {
    if (!trialRunning) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') setNow(Date.now());
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [trialRunning]);

  const remainingMs = trialRunning ? Math.max(0, expiresAtMs - now) : 0;
  const expired = trialRunning && remainingMs === 0;

  // Automatic expiration transition: 'trial' -> 'free' (also runs on app load)
  useEffect(() => {
    if (!profile || !expired || syncing.current) return;
    syncing.current = true;
    verifyAndSyncTrial(profile).finally(() => {
      syncing.current = false;
    });
  }, [expired, profile]);

  const isTrialActive = trialRunning && remainingMs > 0;
  const totalSeconds = Math.floor(remainingMs / 1000);

  const showTrialEndedModal =
    !!profile &&
    !!profile.trialExpiresAt &&
    !profile.trialEndedSeen &&
    status !== 'premium' &&
    (status === 'free' || expired);

  const dismissTrialEnded = useCallback(async () => {
    if (!profile) return;
    try {
      await acknowledgeTrialEnded(profile.uid);
    } catch (err) {
      console.warn('[trial] could not persist dismissal:', err);
    }
  }, [profile]);

  return {
    status: expired ? 'free' : status,
    isTrialActive,
    hasFullAccess: status === 'premium' || isTrialActive,
    remainingMs,
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    expiresAt: expiresAtMs ? new Date(expiresAtMs) : null,
    showTrialEndedModal,
    dismissTrialEnded,
  };
}