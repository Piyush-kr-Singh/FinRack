import { get, onValue, ref, remove, serverTimestamp, set, update } from 'firebase/database';
import { auth, db } from '../config/firebase';

const DATABASE_TIMEOUT_MS = 12000;
const DATABASE_SETUP_HINT =
  'Check your internet connection, make sure Realtime Database is created, confirm VITE_FIREBASE_DATABASE_URL matches your database URL, and confirm Realtime Database rules allow the signed-in user to read/write users/{uid}.';

const requireDatabase = () => {
  if (!db || !auth) {
    throw new Error('Firebase is not configured. Add your Vite Firebase environment variables.');
  }
};

const withDatabaseTimeout = async (request, action) => {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = globalThis.setTimeout(() => {
      reject(
        new Error(
          `Could not ${action} because Realtime Database did not respond. ${DATABASE_SETUP_HINT}`
        )
      );
    }, DATABASE_TIMEOUT_MS);
  });

  try {
    return await Promise.race([request, timeout]);
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
};

export const getDatabaseErrorMessage = (error, action = 'connect to Realtime Database') => {
  const message = error?.message || String(error);
  const code = error?.code || '';

  if (
    code === 'unavailable' ||
    /client is offline|offline|network|did not respond|failed to fetch/i.test(message)
  ) {
    return `Could not ${action} because Realtime Database is offline or unreachable. ${DATABASE_SETUP_HINT}`;
  }

  if (
    code === 'PERMISSION_DENIED' ||
    code === 'permission-denied' ||
    /permission_denied|permission denied|Missing or insufficient permissions/i.test(message)
  ) {
    return `Could not ${action} because Realtime Database rules denied access. Allow the signed-in user to read/write their own users/{uid} data.`;
  }

  return message;
};

const userRef = uid => ref(db, `users/${uid}`);
const profileRef = uid => ref(db, `users/${uid}/profile`);
const portfolioRef = uid => ref(db, `users/${uid}/portfolio`);

// Firebase Realtime Database rejects `undefined` values.
const sanitize = obj => JSON.parse(JSON.stringify(obj));

export const getUserRecord = async uid => {
  requireDatabase();
  const snapshot = await withDatabaseTimeout(get(userRef(uid)), 'load your account');
  return snapshot.exists() ? snapshot.val() : null;
};

export const saveUserProfile = async (uid, profile) => {
  requireDatabase();
  const payload = {
    ...sanitize(profile),
    updatedAt: serverTimestamp(),
  };
  await withDatabaseTimeout(update(profileRef(uid), payload), 'save your profile');
  return {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
};

export const saveUserPortfolio = async (uid, portfolioPayload) => {
  requireDatabase();
  await withDatabaseTimeout(
    set(portfolioRef(uid), sanitize(portfolioPayload)),
    'save your portfolio'
  );
};

export const saveUserRecord = async (uid, profile, portfolioPayload) => {
  requireDatabase();
  const payload = {
    profile: {
      ...sanitize(profile),
      updatedAt: serverTimestamp(),
    },
    portfolio: sanitize(portfolioPayload),
  };
  await withDatabaseTimeout(set(userRef(uid), payload), 'create your cloud profile');
};

export const subscribeToUserPortfolio = (uid, callback, onError) => {
  requireDatabase();
  return onValue(
    portfolioRef(uid),
    snapshot => {
      callback(snapshot.exists() ? snapshot.val() : null);
    },
    error => onError(new Error(getDatabaseErrorMessage(error, 'sync your portfolio')))
  );
};

export const deleteUserRecord = async uid => {
  requireDatabase();
  await withDatabaseTimeout(remove(userRef(uid)), 'delete your account data');
};
