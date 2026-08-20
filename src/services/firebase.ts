import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  onSnapshot,
  getDocFromServer,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Student, Scholarship, Winner, DrawLog, Settings } from '../types';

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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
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

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Test Firestore Connection
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline. Using local cache.');
    }
    return false;
  }
}

// Collection references
export const COLLECTIONS = {
  STUDENTS: 'students',
  SCHOLARSHIPS: 'scholarships',
  WINNERS: 'winners',
  LOGS: 'logs',
  SETTINGS: 'settings',
} as const;

/**
 * Recursively removes any object keys whose value is undefined,
 * which prevents Firestore "Unsupported field value: undefined" errors.
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof data === 'object') {
    const cleanObj: Record<string, any> = {};
    for (const [key, value] of Object.entries(data as Record<string, any>)) {
      if (value !== undefined) {
        cleanObj[key] = typeof value === 'object' && value !== null ? sanitizeForFirestore(value) : value;
      }
    }
    return cleanObj as T;
  }
  return data;
}

// Firestore Service API
export const firestoreService = {
  // Students
  async getStudents(): Promise<Student[]> {
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.STUDENTS));
      return snap.docs.map((d) => d.data() as Student);
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, COLLECTIONS.STUDENTS);
    }
  },

  async setStudent(student: Student): Promise<void> {
    try {
      const safeId = student.StudentID.replace(/[/\\#?]/g, '_');
      const cleanData = sanitizeForFirestore(student);
      await setDoc(doc(db, COLLECTIONS.STUDENTS, safeId), cleanData);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `${COLLECTIONS.STUDENTS}/${student.StudentID}`);
    }
  },

  async batchSetStudents(studentsList: Student[]): Promise<void> {
    try {
      // Chunk into batches of 400 (Firestore max is 500 per batch)
      const chunkSize = 400;
      for (let i = 0; i < studentsList.length; i += chunkSize) {
        const chunk = studentsList.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        chunk.forEach((s) => {
          const safeId = s.StudentID.replace(/[/\\#?]/g, '_');
          const dRef = doc(db, COLLECTIONS.STUDENTS, safeId);
          batch.set(dRef, sanitizeForFirestore(s));
        });
        await batch.commit();
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, COLLECTIONS.STUDENTS);
    }
  },

  async deleteStudent(studentId: string): Promise<void> {
    try {
      const safeId = studentId.replace(/[/\\#?]/g, '_');
      await deleteDoc(doc(db, COLLECTIONS.STUDENTS, safeId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `${COLLECTIONS.STUDENTS}/${studentId}`);
    }
  },

  // Scholarships
  async getScholarships(): Promise<Scholarship[]> {
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.SCHOLARSHIPS));
      return snap.docs.map((d) => d.data() as Scholarship);
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, COLLECTIONS.SCHOLARSHIPS);
    }
  },

  async setScholarship(scholarship: Scholarship): Promise<void> {
    try {
      const safeId = scholarship.ScholarshipID.replace(/[/\\#?]/g, '_');
      const cleanData = sanitizeForFirestore(scholarship);
      await setDoc(doc(db, COLLECTIONS.SCHOLARSHIPS, safeId), cleanData);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `${COLLECTIONS.SCHOLARSHIPS}/${scholarship.ScholarshipID}`);
    }
  },

  async deleteScholarship(scholarshipId: string): Promise<void> {
    try {
      const safeId = scholarshipId.replace(/[/\\#?]/g, '_');
      await deleteDoc(doc(db, COLLECTIONS.SCHOLARSHIPS, safeId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `${COLLECTIONS.SCHOLARSHIPS}/${scholarshipId}`);
    }
  },

  // Winners
  async getWinners(): Promise<Winner[]> {
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.WINNERS));
      return snap.docs.map((d) => d.data() as Winner);
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, COLLECTIONS.WINNERS);
    }
  },

  async addWinner(winner: Winner): Promise<void> {
    try {
      const safeId = winner.DrawID.replace(/[/\\#?]/g, '_');
      const cleanData = sanitizeForFirestore(winner);
      await setDoc(doc(db, COLLECTIONS.WINNERS, safeId), cleanData);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `${COLLECTIONS.WINNERS}/${winner.DrawID}`);
    }
  },

  async batchAddWinners(winnersList: Winner[]): Promise<void> {
    try {
      const batch = writeBatch(db);
      winnersList.forEach((w) => {
        const safeId = w.DrawID.replace(/[/\\#?]/g, '_');
        const dRef = doc(db, COLLECTIONS.WINNERS, safeId);
        batch.set(dRef, sanitizeForFirestore(w));
      });
      await batch.commit();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, COLLECTIONS.WINNERS);
    }
  },

  async deleteWinner(drawId: string): Promise<void> {
    try {
      const safeId = drawId.replace(/[/\\#?]/g, '_');
      await deleteDoc(doc(db, COLLECTIONS.WINNERS, safeId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `${COLLECTIONS.WINNERS}/${drawId}`);
    }
  },

  // Logs
  async getLogs(): Promise<DrawLog[]> {
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.LOGS));
      return snap.docs.map((d) => d.data() as DrawLog);
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, COLLECTIONS.LOGS);
    }
  },

  async addLog(logEntry: DrawLog): Promise<void> {
    try {
      const safeId = logEntry.LogID.replace(/[/\\#?]/g, '_');
      const cleanData = sanitizeForFirestore(logEntry);
      await setDoc(doc(db, COLLECTIONS.LOGS, safeId), cleanData);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `${COLLECTIONS.LOGS}/${logEntry.LogID}`);
    }
  },

  // Settings
  async getSettings(): Promise<Settings | null> {
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.SETTINGS, 'app_config'));
      if (snap.exists()) {
        return snap.data() as Settings;
      }
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, `${COLLECTIONS.SETTINGS}/app_config`);
    }
  },

  async setSettings(settings: Settings): Promise<void> {
    try {
      const cleanData = sanitizeForFirestore(settings);
      await setDoc(doc(db, COLLECTIONS.SETTINGS, 'app_config'), cleanData);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `${COLLECTIONS.SETTINGS}/app_config`);
    }
  },

  // Real-time Listeners for instant multi-user synchronization
  subscribeToAll(onUpdate: (data: {
    students: Student[];
    scholarships: Scholarship[];
    winners: Winner[];
    settings?: Settings;
  }) => void): () => void {
    let currentStudents: Student[] = [];
    let currentScholarships: Scholarship[] = [];
    let currentWinners: Winner[] = [];
    let currentSettings: Settings | undefined;

    const unsubStudents = onSnapshot(
      collection(db, COLLECTIONS.STUDENTS),
      (snap) => {
        currentStudents = snap.docs.map((d) => d.data() as Student);
        onUpdate({
          students: currentStudents,
          scholarships: currentScholarships,
          winners: currentWinners,
          settings: currentSettings,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, COLLECTIONS.STUDENTS);
      }
    );

    const unsubScholarships = onSnapshot(
      collection(db, COLLECTIONS.SCHOLARSHIPS),
      (snap) => {
        currentScholarships = snap.docs.map((d) => d.data() as Scholarship);
        onUpdate({
          students: currentStudents,
          scholarships: currentScholarships,
          winners: currentWinners,
          settings: currentSettings,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, COLLECTIONS.SCHOLARSHIPS);
      }
    );

    const unsubWinners = onSnapshot(
      collection(db, COLLECTIONS.WINNERS),
      (snap) => {
        currentWinners = snap.docs.map((d) => d.data() as Winner);
        onUpdate({
          students: currentStudents,
          scholarships: currentScholarships,
          winners: currentWinners,
          settings: currentSettings,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, COLLECTIONS.WINNERS);
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, COLLECTIONS.SETTINGS, 'app_config'),
      (snap) => {
        if (snap.exists()) {
          currentSettings = snap.data() as Settings;
          onUpdate({
            students: currentStudents,
            scholarships: currentScholarships,
            winners: currentWinners,
            settings: currentSettings,
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `${COLLECTIONS.SETTINGS}/app_config`);
      }
    );

    return () => {
      unsubStudents();
      unsubScholarships();
      unsubWinners();
      unsubSettings();
    };
  },
};
