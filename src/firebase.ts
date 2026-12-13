import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { AiHistoryRecord, AiStyle, AiVoiceOption } from './types';
import {
  formatDateKey,
  sanitizeUserSettingsPayload,
} from './utils/apiValidation';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface CloudUserSettings {
  ownerId: string;
  familyName: string;
  dailyLimit: number;
  sleepLockEnabled: boolean;
  darkMode: boolean;
  autoNightEnabled: boolean;
  nightScheduleIdx: number;
  selectedVoice: AiVoiceOption;
  aiStyle: AiStyle;
  favoriteStoryIds: string[];
  cachedEpisodeKeys: string[];
  mixerPreset: string;
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

/**
 * Loads existing user settings or creates the initial UserSettings doc for a verified owner.
 */
export async function loadOrInitCloudUserSettings(
  user: User,
  defaults: Omit<CloudUserSettings, 'ownerId'>
): Promise<CloudUserSettings> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Partial<CloudUserSettings>;
      return {
        ownerId: user.uid,
        familyName: data.familyName || defaults.familyName,
        dailyLimit:
          typeof data.dailyLimit === 'number'
            ? data.dailyLimit
            : defaults.dailyLimit,
        sleepLockEnabled:
          typeof data.sleepLockEnabled === 'boolean'
            ? data.sleepLockEnabled
            : defaults.sleepLockEnabled,
        darkMode:
          typeof data.darkMode === 'boolean' ? data.darkMode : defaults.darkMode,
        autoNightEnabled:
          typeof data.autoNightEnabled === 'boolean'
            ? data.autoNightEnabled
            : defaults.autoNightEnabled,
        nightScheduleIdx:
          typeof data.nightScheduleIdx === 'number'
            ? data.nightScheduleIdx
            : defaults.nightScheduleIdx,
        selectedVoice: data.selectedVoice || defaults.selectedVoice,
        aiStyle: data.aiStyle || defaults.aiStyle,
        favoriteStoryIds: Array.isArray(data.favoriteStoryIds)
          ? data.favoriteStoryIds
          : defaults.favoriteStoryIds,
        cachedEpisodeKeys: Array.isArray(data.cachedEpisodeKeys)
          ? data.cachedEpisodeKeys
          : defaults.cachedEpisodeKeys,
        mixerPreset: data.mixerPreset || defaults.mixerPreset,
      };
    }

    const sanitized = sanitizeUserSettingsPayload({
      ...defaults,
      familyName: user.displayName
        ? `${user.displayName.slice(0, 20)}的家庭电台`
        : defaults.familyName,
    });

    await setDoc(ref, {
      ownerId: user.uid,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      ownerId: user.uid,
      ...sanitized,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Action 1: Update parental guard & appearance preferences (matches Action 1 in firestore.rules).
 */
export async function syncCloudPreferences(
  uid: string,
  prefs: {
    familyName: string;
    dailyLimit: number;
    sleepLockEnabled: boolean;
    darkMode: boolean;
    autoNightEnabled: boolean;
    nightScheduleIdx: number;
    selectedVoice: AiVoiceOption;
    aiStyle: AiStyle;
    mixerPreset: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const sanitized = sanitizeUserSettingsPayload({
    ...prefs,
    favoriteStoryIds: [],
    cachedEpisodeKeys: [],
  });

  try {
    await updateDoc(ref, {
      familyName: sanitized.familyName,
      dailyLimit: sanitized.dailyLimit,
      sleepLockEnabled: sanitized.sleepLockEnabled,
      darkMode: sanitized.darkMode,
      autoNightEnabled: sanitized.autoNightEnabled,
      nightScheduleIdx: sanitized.nightScheduleIdx,
      selectedVoice: sanitized.selectedVoice,
      aiStyle: sanitized.aiStyle,
      mixerPreset: sanitized.mixerPreset,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Action 2: Update bounded favorites & cached episodes (matches Action 2 in firestore.rules).
 */
export async function syncCloudLibrary(
  uid: string,
  favoriteStoryIds: string[],
  cachedEpisodeKeys: string[]
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const sanitized = sanitizeUserSettingsPayload({
    familyName: '林小星的家庭电台',
    dailyLimit: 45,
    sleepLockEnabled: true,
    darkMode: false,
    autoNightEnabled: false,
    nightScheduleIdx: 0,
    selectedVoice: '温柔妈妈音',
    aiStyle: 'gentle',
    mixerPreset: 'forest',
    favoriteStoryIds,
    cachedEpisodeKeys,
  });

  try {
    await updateDoc(ref, {
      favoriteStoryIds: sanitized.favoriteStoryIds,
      cachedEpisodeKeys: sanitized.cachedEpisodeKeys,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Loads latest 10 AI Q&A history messages from users/{uid}/aiMessages.
 */
export async function loadCloudAiHistory(
  uid: string
): Promise<AiHistoryRecord[]> {
  const path = `users/${uid}/aiMessages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'aiMessages'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as {
          question?: string;
          styleLabel?: string;
          createdAt?: Timestamp;
        };
        const ts = data.createdAt?.toDate();
        const sortMs = ts ? ts.getTime() : 0;
        const timeLabel = ts
          ? `${String(ts.getHours()).padStart(2, '0')}:${String(
              ts.getMinutes()
            ).padStart(2, '0')}`
          : '刚刚';
        return {
          sortMs,
          record: {
            time: timeLabel,
            q: data.question || '',
            style: data.styleLabel || '温柔哄睡',
          },
        };
      })
      .sort((a, b) => b.sortMs - a.sortMs)
      .slice(0, 10)
      .map((item) => item.record);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Persists a Little Deer AI Q&A record into users/{uid}/aiMessages/{messageId}.
 */
export async function saveCloudAiMessage(
  uid: string,
  payload: {
    question: string;
    answer: string;
    style: AiStyle;
  }
): Promise<void> {
  const messageId = `msg_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
  const path = `users/${uid}/aiMessages/${messageId}`;
  const ref = doc(db, 'users', uid, 'aiMessages', messageId);

  try {
    await setDoc(ref, {
      ownerId: uid,
      question: payload.question.trim().slice(0, 200),
      answer: payload.answer.trim().slice(0, 1200),
      style: payload.style,
      styleLabel: payload.style === 'gentle' ? '温柔哄睡' : '活泼探索',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Loads up to 14 days of daily listening logs for the signed-in user.
 */
export async function loadCloudListeningLogs(
  uid: string
): Promise<Record<string, { minutes: number; storiesCount: number }>> {
  const path = `users/${uid}/listeningLogs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'listeningLogs'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const result: Record<string, { minutes: number; storiesCount: number }> = {};
    snap.docs
      .map((d) => d.data() as { dateKey?: string; minutes?: number; storiesCount?: number })
      .sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''))
      .slice(0, 14)
      .forEach((data) => {
        if (data.dateKey) {
          result[data.dateKey] = {
            minutes: typeof data.minutes === 'number' ? data.minutes : 0,
            storiesCount:
              typeof data.storiesCount === 'number' ? data.storiesCount : 0,
          };
        }
      });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Upserts today's listening minutes and story count in users/{uid}/listeningLogs/{YYYY-MM-DD}.
 */
export async function recordCloudListeningMinutes(
  uid: string,
  addedMinutes: number,
  addedStories: number = 0
): Promise<{ minutes: number; storiesCount: number }> {
  const dateKey = formatDateKey();
  const path = `users/${uid}/listeningLogs/${dateKey}`;
  const ref = doc(db, 'users', uid, 'listeningLogs', dateKey);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const cur = snap.data() as { minutes?: number; storiesCount?: number };
      const nextMinutes = Math.min(240, (cur.minutes || 0) + addedMinutes);
      const nextStories = Math.min(50, (cur.storiesCount || 0) + addedStories);
      await updateDoc(ref, {
        minutes: nextMinutes,
        storiesCount: nextStories,
        updatedAt: serverTimestamp(),
      });
      return { minutes: nextMinutes, storiesCount: nextStories };
    }

    const minutes = Math.max(0, Math.min(240, addedMinutes));
    const storiesCount = Math.max(0, Math.min(50, addedStories));
    await setDoc(ref, {
      ownerId: uid,
      dateKey,
      minutes,
      storiesCount,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { minutes, storiesCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Loads up to 60 sleep diary entries for the signed-in family account.
 */
export async function loadCloudSleepDiary(
  uid: string
): Promise<Record<string, import('./utils/sleepDiaryLogic').SleepDiaryEntry>> {
  const path = `users/${uid}/sleepDiary`;
  try {
    const q = query(
      collection(db, 'users', uid, 'sleepDiary'),
      where('ownerId', '==', uid),
      limit(60)
    );
    const snap = await getDocs(q);
    const result: Record<
      string,
      import('./utils/sleepDiaryLogic').SleepDiaryEntry
    > = {};
    snap.docs.forEach((d) => {
      const data = d.data() as Partial<
        import('./utils/sleepDiaryLogic').SleepDiaryEntry
      >;
      if (data.dateKey) {
        result[data.dateKey] = {
          dateKey: data.dateKey,
          bedtime: data.bedtime || '21:00',
          mood:
            data.mood === 'sweet' ||
            data.mood === 'calm' ||
            data.mood === 'coaxed'
              ? data.mood
              : 'sweet',
          flowerEarned: Boolean(data.flowerEarned),
          storyTitle: data.storyTitle || '《晚安故事电台》',
          note: data.note || '',
        };
      }
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Creates or updates a single day's sleep diary & Little Red Flower entry in Firestore.
 */
export async function saveCloudSleepDiaryEntry(
  uid: string,
  entry: import('./utils/sleepDiaryLogic').SleepDiaryEntry
): Promise<void> {
  const path = `users/${uid}/sleepDiary/${entry.dateKey}`;
  const ref = doc(db, 'users', uid, 'sleepDiary', entry.dateKey);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        bedtime: entry.bedtime,
        mood: entry.mood,
        flowerEarned: entry.flowerEarned,
        storyTitle: entry.storyTitle,
        note: entry.note,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    await setDoc(ref, {
      ownerId: uid,
      dateKey: entry.dateKey,
      bedtime: entry.bedtime,
      mood: entry.mood,
      flowerEarned: entry.flowerEarned,
      storyTitle: entry.storyTitle,
      note: entry.note,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
