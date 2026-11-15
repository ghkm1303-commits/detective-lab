import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase'; // adjust to your firebase init path
import { initializeUserProfile } from './trialService';

export async function signUpWithEmail(email, password, displayName) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName });
  await initializeUserProfile(cred.user); // creates profile + starts 24h trial

  // The auth listener may have created the doc before displayName was set.
  try {
    await updateDoc(doc(db, 'users', cred.user.uid), { displayName });
  } catch (err) {
    console.warn('[auth] displayName sync skipped:', err);
  }
  return cred.user;
}

export async function signInWithEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await initializeUserProfile(cred.user);
  return cred.user;
}

export async function signInWithGoogle() {
  const cred = await signInWithPopup(auth, new GoogleAuthProvider());
  await initializeUserProfile(cred.user); // trial only if account is brand new
  return cred.user;
}

export const logout = () => signOut(auth);