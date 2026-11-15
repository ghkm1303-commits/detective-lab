import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase'; // adjust to your firebase init path
import { initializeUserProfile } from '../services/trialService';

export function useAuth() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Auth state + guarantee a profile doc exists
  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      try {
        await initializeUserProfile(user);
      } catch (err) {
        console.error('[auth] profile init failed:', err);
        setLoading(false);
      }
    });
  }, []);

  // Live profile (reflects trial -> free changes instantly, on every device)
  useEffect(() => {
    if (!firebaseUser) return;
    return onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snap) => {
        setProfile(snap.exists() ? snap.data() : null);
        setLoading(false);
      },
      (err) => {
        console.error('[auth] profile listener error:', err);
        setLoading(false);
      },
    );
  }, [firebaseUser?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  return { user: firebaseUser, profile, loading };
}