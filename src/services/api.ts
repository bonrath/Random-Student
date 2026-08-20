import {
  Student,
  Scholarship,
  Winner,
  Settings,
  DrawLog,
  DashboardStats,
  ApiResponse,
  isYes,
  isNo,
  isActiveSch,
  isCompletedSch,
} from '../types';
import { firestoreService, testFirestoreConnection } from './firebase';

const API_KEY_STORAGE = 'rsss_apps_script_url';
const LOCAL_STUDENTS_KEY = 'rsss_students_data';
const LOCAL_SCHOLARSHIPS_KEY = 'rsss_scholarships_data';
const LOCAL_WINNERS_KEY = 'rsss_winners_data';
const LOCAL_LOGS_KEY = 'rsss_logs_data';
const LOCAL_SETTINGS_KEY = 'rsss_settings_data';
const LOCAL_DELETED_WINNERS_KEY = 'rsss_deleted_winners_data';

// Helper to deduplicate winners list so no student can win the same scholarship twice
function deduplicateWinners(winners: Winner[]): Winner[] {
  if (!Array.isArray(winners)) return [];
  const seen = new Set<string>();
  const result: Winner[] = [];
  for (const w of winners) {
    if (!w) continue;
    const stId = String(w.StudentID ?? '').trim().toLowerCase();
    const schId = String(w.ScholarshipID ?? '').trim().toLowerCase();
    if (!stId) continue;
    
    const key = `${stId}_${schId}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(w);
    }
  }
  return result;
}

function getDeletedWinnerKeys(): Set<string> {
  const keys = getLocalData<string[]>(LOCAL_DELETED_WINNERS_KEY, []);
  return new Set(keys.map((k) => String(k).trim().toLowerCase()));
}

function addDeletedWinnerKeys(keysToAdd: string[]): void {
  const existing = getLocalData<string[]>(LOCAL_DELETED_WINNERS_KEY, []);
  const set = new Set(existing.map((k) => String(k).trim().toLowerCase()));
  keysToAdd.forEach((k) => {
    if (k && String(k).trim()) set.add(String(k).trim().toLowerCase());
  });
  setLocalData(LOCAL_DELETED_WINNERS_KEY, Array.from(set));
}

function unmarkDeletedWinnerKey(studentId: string, scholarshipId?: string): void {
  const existing = getLocalData<string[]>(LOCAL_DELETED_WINNERS_KEY, []);
  const cleanStId = String(studentId).trim().toLowerCase();
  const cleanSchId = String(scholarshipId ?? '').trim().toLowerCase();

  const filtered = existing.filter((k) => {
    const lower = String(k).trim().toLowerCase();
    if (lower === cleanStId) return false;
    if (cleanSchId && lower === `${cleanStId}_${cleanSchId}`) return false;
    return true;
  });
  setLocalData(LOCAL_DELETED_WINNERS_KEY, filtered);
}

// BroadcastChannel for instant same-device multi-tab synchronization
function notifyLocalSync() {
  if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel('rsss_sync_channel');
      bc.postMessage({ type: 'DATA_UPDATED', timestamp: Date.now() });
      bc.close();
    } catch (e) {}
  }
}

// Optional default Apps Script URL - if provided, all devices will use it automatically
const HARDCODED_DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbz3YcUBjc_zQc4I7aFge2_WKp8_0kmmAHvlL-WPIm6eMPvEdbpn92Jy6OrjWBMxGb7f/exec';

export function getStoredApiUrl(): string {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    // 1. Check if URL contains ?api_url= or ?url=
    const params = new URLSearchParams(window.location.search);
    const paramUrl = params.get('api_url') || params.get('url');
    if (paramUrl && paramUrl.trim().startsWith('http')) {
      const cleanUrl = paramUrl.trim();
      localStorage.setItem(API_KEY_STORAGE, cleanUrl);
      // Clean up URL parameters seamlessly without page reload
      const newUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, '', newUrl);
      return cleanUrl;
    }

    // 2. Check localStorage
    const saved = localStorage.getItem(API_KEY_STORAGE);
    if (saved && saved.trim()) return saved.trim();
  }

  // 3. Fallback to hardcoded URL or environment variable
  return HARDCODED_DEFAULT_API_URL || (import.meta as any).env?.VITE_APPS_SCRIPT_URL || '';
}

export function setStoredApiUrl(url: string): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(API_KEY_STORAGE, url.trim());
}

// Default Seed Data for Local Fallback Mode
const DEFAULT_STUDENTS: Student[] = [
  { StudentID: 'ST001', 'Student Name': 'សុខា', Phone: '088123456', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST002', 'Student Name': 'សុភា', Phone: '097123456', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST003', 'Student Name': 'រឿត ប៊ុនរ៉ាត់', Phone: '096123456', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST004', 'Student Name': 'វិសាល', Phone: '012345678', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST005', 'Student Name': 'ដារ៉ា', Phone: '015987654', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST006', 'Student Name': 'ស្រីពៅ', Phone: '092112233', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST007', 'Student Name': 'ចាន់ធី', Phone: '089445566', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST008', 'Student Name': 'សុជាតិ', Phone: '077889900', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST009', 'Student Name': 'ចាន់ដារ៉ា', Phone: '093114477', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST010', 'Student Name': 'កល្យាណ', Phone: '086332211', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST011', 'Student Name': 'ប៊ុនធឿន', Phone: '010556677', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST012', 'Student Name': 'ម៉ាលី', Phone: '098223344', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST013', 'Student Name': 'រតនៈ', Phone: '017887766', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST014', 'Student Name': 'ធីដា', Phone: '069554433', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST015', 'Student Name': 'សុវណ្ណ', Phone: '085221100', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST016', 'Student Name': 'សុខជា', Phone: '096998877', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST017', 'Student Name': 'ម៉ានិត', Phone: '078443322', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST018', 'Student Name': 'ចិន្តា', Phone: '097334455', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST019', 'Student Name': 'ឧត្តម', Phone: '011667788', Eligible: 'Yes', Winner: 'No' },
  { StudentID: 'ST020', 'Student Name': 'សម្បត្តិ', Phone: '089221144', Eligible: 'Yes', Winner: 'No' },
];

const DEFAULT_SCHOLARSHIPS: Scholarship[] = [
  {
    ScholarshipID: 'SCH001',
    'Scholarship Name': 'អាហារូបករណ៍ប្រចាំខែ',
    Description: 'Monthly Student Support Scholarship',
    Prize: '$50',
    'Number of Winners': 5,
    Status: 'Active',
    CreatedDate: new Date().toISOString().split('T')[0],
  },
  {
    ScholarshipID: 'SCH002',
    'Scholarship Name': 'អាហារូបករណ៍ឆ្នើម',
    Description: 'Excellence Academic Scholarship',
    Prize: '$100',
    'Number of Winners': 3,
    Status: 'Active',
    CreatedDate: new Date().toISOString().split('T')[0],
  },
];

const DEFAULT_SETTINGS: Settings = {
  ApplicationName: 'Random Student Scholarship System',
  DefaultLanguage: 'km',
  AnimationDuration: 5,
  EnableSound: 'Yes',
  EnableConfetti: 'Yes',
  ApiUrl: '',
};

const _memoryCache: Record<string, { raw: string; parsed: any }> = {};

function getLocalData<T>(key: string, defaultVal: T): T {
  if (typeof localStorage === 'undefined') return defaultVal;
  const item = localStorage.getItem(key);
  if (!item) {
    const rawDefault = JSON.stringify(defaultVal);
    localStorage.setItem(key, rawDefault);
    _memoryCache[key] = { raw: rawDefault, parsed: defaultVal };
    return defaultVal;
  }

  const cached = _memoryCache[key];
  if (cached && cached.raw === item) {
    return cached.parsed;
  }

  try {
    const parsed = JSON.parse(item);
    _memoryCache[key] = { raw: item, parsed };
    return parsed;
  } catch (e) {
    return defaultVal;
  }
}

function setLocalData<T>(key: string, data: T): void {
  if (typeof localStorage === 'undefined') return;
  const raw = JSON.stringify(data);
  localStorage.setItem(key, raw);
  _memoryCache[key] = { raw, parsed: data };
}

function logLocalAction(scholarshipID: string, action: string, studentID: string, details: string) {
  const logs = getLocalData<DrawLog[]>(LOCAL_LOGS_KEY, []);
  const now = new Date();
  const newLog: DrawLog = {
    LogID: 'LOG' + String(Date.now()).slice(-8),
    ScholarshipID: scholarshipID || 'N/A',
    Action: action,
    StudentID: studentID || 'N/A',
    Details: details,
    Date: now.toISOString().split('T')[0],
    Time: now.toTimeString().split(' ')[0],
  };
  logs.unshift(newLog);
  setLocalData(LOCAL_LOGS_KEY, logs);
}

// Request Helper for Google Apps Script Web App
async function sendAppsScriptRequest<T>(action: string, payload: any = {}): Promise<ApiResponse<T>> {
  const url = getStoredApiUrl();
  if (!url) {
    throw new Error('No API URL configured');
  }

  try {
    let targetUrl = url;
    targetUrl += (targetUrl.includes('?') ? '&' : '?') + 'action=' + action;

    let options: RequestInit = {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8', // GAS requires text/plain to avoid CORS preflight issues
      },
      body: JSON.stringify({ action, ...payload }),
    };

    if (
      action === 'getStudents' ||
      action === 'getAllData' ||
      action === 'getEligibleStudents' ||
      action === 'getScholarships' ||
      action === 'getWinners' ||
      action === 'getDashboardStats' ||
      action === 'getSettings'
    ) {
      options = { method: 'GET' };
    }

    const res = await fetch(targetUrl, options);
    const rawText = await res.text();

    let json: any;
    try {
      json = JSON.parse(rawText);
    } catch {
      if (rawText.trim().toLowerCase().startsWith('<!doctype') || rawText.includes('<html')) {
        if (targetUrl.includes('/edit')) {
          throw new Error('URL is an Apps Script Editor URL. Please deploy as Web App and copy the /exec URL.');
        }
        throw new Error('Google Apps Script Web App returned HTML instead of JSON. Ensure deployment access is set to "Anyone" and "Execute as: Me".');
      }
      throw new Error('Invalid JSON response from Google Apps Script Web App');
    }

    return json;
  } catch (err: any) {
    throw new Error(err.message || 'Unable to connect to Google Sheets.');
  }
}

export const api = {
  async testConnection(url: string): Promise<ApiResponse> {
    try {
      const targetUrl = url + (url.includes('?') ? '&' : '?') + 'action=getSettings';
      const res = await fetch(targetUrl, { method: 'GET' });
      const rawText = await res.text();

      let json: any;
      try {
        json = JSON.parse(rawText);
      } catch {
        if (rawText.trim().toLowerCase().startsWith('<!doctype') || rawText.includes('<html')) {
          if (targetUrl.includes('/edit')) {
            return {
              success: false,
              message: 'URL appears to be an Apps Script Editor URL. Please deploy as Web App and copy the /exec URL.',
            };
          }
          return {
            success: false,
            message: 'Web App returned HTML instead of JSON. Ensure deployment access is set to "Anyone" and "Execute as: Me".',
          };
        }
        return { success: false, message: 'Invalid JSON response from Google Apps Script Web App' };
      }

      if (json && json.success !== undefined) {
        return { success: true, message: 'Successfully connected to Google Sheets!' };
      }
      return { success: false, message: 'Invalid response format from Google Apps Script Web App' };
    } catch (e: any) {
      return { success: false, message: e.message || 'Connection failed' };
    }
  },

  getLocalAllData() {
    const url = getStoredApiUrl();
    const rawStudents = getLocalData<Student[]>(LOCAL_STUDENTS_KEY, DEFAULT_STUDENTS);
    const scholarships = getLocalData<Scholarship[]>(LOCAL_SCHOLARSHIPS_KEY, DEFAULT_SCHOLARSHIPS);
    const rawWinners = getLocalData<Winner[]>(LOCAL_WINNERS_KEY, []);
    const deletedSet = getDeletedWinnerKeys();

    // Clean & deduplicate winners against deleted keys
    const validWinners = deduplicateWinners(
      rawWinners.filter((w) => {
        if (!w) return false;
        const stId = String(w.StudentID ?? '').trim().toLowerCase();
        const schId = String(w.ScholarshipID ?? '').trim().toLowerCase();
        const fullKey = `${stId}_${schId}`;
        const drawId = String(w.DrawID ?? '').trim().toLowerCase();
        return !deletedSet.has(stId) && !deletedSet.has(fullKey) && (!drawId || !deletedSet.has(drawId));
      })
    );

    if (validWinners.length !== rawWinners.length) {
      setLocalData(LOCAL_WINNERS_KEY, validWinners);
    }

    const winnerStudentIds = new Set(
      validWinners.map((w) => String(w.StudentID ?? '').trim().toLowerCase())
    );

    // Reconcile students' Winner status
    const students = rawStudents.map((s) => {
      const stId = String(s.StudentID ?? '').trim().toLowerCase();
      const isWinner = winnerStudentIds.has(stId);
      return {
        ...s,
        Winner: (isWinner ? 'Yes' : 'No') as 'Yes' | 'No',
      };
    });

    const localSettings = getLocalData<Settings>(LOCAL_SETTINGS_KEY, DEFAULT_SETTINGS);
    localSettings.ApiUrl = url;

    const totalStudents = students.length;
    const eligibleStudents = students.filter((s) => isYes(s.Eligible)).length;
    const totalWinners = validWinners.length;
    const remainingEligible = students.filter(
      (s) => isYes(s.Eligible) && isNo(s.Winner)
    ).length;
    const activeScholarships = scholarships.filter((s) => isActiveSch(s.Status)).length;
    const completedScholarships = scholarships.filter((s) => isCompletedSch(s.Status)).length;

    return {
      students,
      scholarships,
      winners: validWinners,
      stats: {
        totalStudents,
        eligibleStudents,
        totalWinners,
        remainingEligible,
        activeScholarships,
        completedScholarships,
      },
      settings: localSettings,
    };
  },

  async getStudents(): Promise<ApiResponse<Student[]>> {
    const localData = this.getLocalAllData();
    return { success: true, message: 'Loaded students', data: localData.students };
  },

  async getEligibleStudents(): Promise<ApiResponse<Student[]>> {
    const localData = this.getLocalAllData();
    const eligible = localData.students.filter(
      (s) => isYes(s.Eligible) && isNo(s.Winner)
    );
    return { success: true, message: 'Eligible students', data: eligible };
  },

  async getScholarships(): Promise<ApiResponse<Scholarship[]>> {
    const scholarships = getLocalData<Scholarship[]>(LOCAL_SCHOLARSHIPS_KEY, DEFAULT_SCHOLARSHIPS);
    const url = getStoredApiUrl();
    if (url) {
      sendAppsScriptRequest<Scholarship[]>('getScholarships')
        .then((res) => {
          if (res.success && Array.isArray(res.data)) {
            setLocalData(LOCAL_SCHOLARSHIPS_KEY, res.data);
          }
        })
        .catch(() => {});
    }
    return { success: true, message: 'Loaded scholarships', data: scholarships };
  },

  async getWinners(): Promise<ApiResponse<Winner[]>> {
    const localData = this.getLocalAllData();
    return { success: true, message: 'Loaded winners', data: localData.winners };
  },

  async getDashboardStats(): Promise<ApiResponse<DashboardStats>> {
    const local = this.getLocalAllData();
    return { success: true, message: 'Dashboard stats calculated', data: local.stats };
  },

  async getLogs(): Promise<ApiResponse<DrawLog[]>> {
    const logs = getLocalData<DrawLog[]>(LOCAL_LOGS_KEY, []);
    return { success: true, message: 'Loaded draw logs', data: logs };
  },

  async getSettings(): Promise<ApiResponse<Settings>> {
    const local = this.getLocalAllData();
    const url = getStoredApiUrl();
    if (url) {
      sendAppsScriptRequest<any>('getSettings')
        .then((res) => {
          if (res.success && res.data) {
            const s = { ...DEFAULT_SETTINGS, ...res.data, ApiUrl: url };
            setLocalData(LOCAL_SETTINGS_KEY, s);
          }
        })
        .catch(() => {});
    }
    return { success: true, message: 'Loaded settings', data: local.settings };
  },

  async getAllData(forceFetch = true): Promise<ApiResponse<{
    students: Student[];
    scholarships: Scholarship[];
    winners: Winner[];
    stats: DashboardStats;
    settings: Settings;
  }>> {
    const url = getStoredApiUrl();

    // 1. Try Firebase Firestore First (Cloud-First Sync)
    if (forceFetch) {
      try {
        const [remoteStudents, remoteScholarships, remoteWinners, remoteSettings] = await Promise.all([
          firestoreService.getStudents().catch(() => []),
          firestoreService.getScholarships().catch(() => []),
          firestoreService.getWinners().catch(() => []),
          firestoreService.getSettings().catch(() => null),
        ]);

        if (remoteStudents && remoteStudents.length > 0) {
          const deletedSet = getDeletedWinnerKeys();
          const cleanWinners = deduplicateWinners(
            (remoteWinners || []).filter((w) => {
              if (!w) return false;
              const stId = String(w.StudentID ?? '').trim().toLowerCase();
              const schId = String(w.ScholarshipID ?? '').trim().toLowerCase();
              const fullKey = `${stId}_${schId}`;
              const drawId = String(w.DrawID ?? '').trim().toLowerCase();
              return !deletedSet.has(stId) && !deletedSet.has(fullKey) && (!drawId || !deletedSet.has(drawId));
            })
          );

          const winnerStudentIds = new Set(cleanWinners.map((w) => String(w.StudentID).trim().toLowerCase()));
          const reconciledStudents = remoteStudents.map((s) => {
            const stId = String(s.StudentID ?? '').trim().toLowerCase();
            return {
              ...s,
              Winner: (winnerStudentIds.has(stId) ? 'Yes' : 'No') as 'Yes' | 'No',
            };
          });

          setLocalData(LOCAL_STUDENTS_KEY, reconciledStudents);
          if (remoteScholarships && remoteScholarships.length > 0) {
            setLocalData(LOCAL_SCHOLARSHIPS_KEY, remoteScholarships);
          }
          setLocalData(LOCAL_WINNERS_KEY, cleanWinners);

          if (remoteSettings) {
            setLocalData(LOCAL_SETTINGS_KEY, { ...DEFAULT_SETTINGS, ...remoteSettings });
          }

          const freshLocal = this.getLocalAllData();
          return {
            success: true,
            message: 'All data synced with Firebase Firestore',
            data: freshLocal,
          };
        } else {
          // If Firestore is empty on initial setup, seed it automatically with defaults!
          const currentLocal = this.getLocalAllData();
          if (currentLocal.students.length > 0) {
            firestoreService.batchSetStudents(currentLocal.students).catch(() => {});
            currentLocal.scholarships.forEach((sch) => {
              firestoreService.setScholarship(sch).catch(() => {});
            });
            firestoreService.setSettings(currentLocal.settings).catch(() => {});
          }
        }
      } catch (e) {
        console.warn('Firestore fetch returned:', e);
      }
    }

    // 2. Fallback to Google Apps Script if configured
    if (url && forceFetch) {
      try {
        const res = await sendAppsScriptRequest<{
          students: Student[];
          scholarships: Scholarship[];
          winners: Winner[];
          stats: DashboardStats;
          settings: any;
        }>('getAllData');

        if (res && res.success && res.data) {
          const deletedSet = getDeletedWinnerKeys();

          // Filter remote winners against locally deleted keys
          const remoteWinners = Array.isArray(res.data.winners)
            ? res.data.winners.filter((w) => {
                if (!w) return false;
                const stId = String(w.StudentID ?? '').trim().toLowerCase();
                const schId = String(w.ScholarshipID ?? '').trim().toLowerCase();
                const fullKey = `${stId}_${schId}`;
                const drawId = String(w.DrawID ?? '').trim().toLowerCase();
                return !deletedSet.has(stId) && !deletedSet.has(fullKey) && (!drawId || !deletedSet.has(drawId));
              })
            : [];

          const localWinners = getLocalData<Winner[]>(LOCAL_WINNERS_KEY, []).filter((w) => {
            if (!w) return false;
            const stId = String(w.StudentID ?? '').trim().toLowerCase();
            const schId = String(w.ScholarshipID ?? '').trim().toLowerCase();
            const fullKey = `${stId}_${schId}`;
            const drawId = String(w.DrawID ?? '').trim().toLowerCase();
            return !deletedSet.has(stId) && !deletedSet.has(fullKey) && (!drawId || !deletedSet.has(drawId));
          });

          const mergedWinners = deduplicateWinners([...localWinners, ...remoteWinners]);
          setLocalData(LOCAL_WINNERS_KEY, mergedWinners);

          const winnerStudentIds = new Set(
            mergedWinners.map((w) => String(w.StudentID).trim().toLowerCase())
          );
          const remoteStudents = Array.isArray(res.data.students)
            ? res.data.students
            : getLocalData<Student[]>(LOCAL_STUDENTS_KEY, DEFAULT_STUDENTS);

          const mergedStudents = remoteStudents.map((s) => {
            const stId = String(s.StudentID ?? '').trim().toLowerCase();
            return {
              ...s,
              Winner: (winnerStudentIds.has(stId) ? 'Yes' : 'No') as 'Yes' | 'No',
            };
          });
          setLocalData(LOCAL_STUDENTS_KEY, mergedStudents);

          if (Array.isArray(res.data.scholarships)) {
            setLocalData(LOCAL_SCHOLARSHIPS_KEY, res.data.scholarships);
          }

          const fullSettings = { ...DEFAULT_SETTINGS, ...res.data.settings, ApiUrl: url };
          setLocalData(LOCAL_SETTINGS_KEY, fullSettings);

          const freshLocal = this.getLocalAllData();
          return {
            success: true,
            message: 'All data loaded from Google Sheets',
            data: {
              students: freshLocal.students,
              scholarships: freshLocal.scholarships,
              winners: freshLocal.winners,
              stats: freshLocal.stats,
              settings: fullSettings,
            },
          };
        }
      } catch (e) {
        console.warn('Error fetching fresh data from Google Sheets:', e);
      }
    }

    const local = this.getLocalAllData();
    return {
      success: true,
      message: 'Local data loaded',
      data: local,
    };
  },

  async addStudent(student: Omit<Student, 'Winner'> & { Winner?: 'Yes' | 'No' }): Promise<ApiResponse> {
    const url = getStoredApiUrl();
    const payload = {
      StudentID: String(student.StudentID ?? '').trim(),
      'Student Name': String(student['Student Name'] ?? '').trim(),
      Phone: String(student.Phone ?? '').trim(),
      Eligible: student.Eligible || 'Yes',
      Winner: student.Winner || 'No',
    };

    const students = getLocalData<Student[]>(LOCAL_STUDENTS_KEY, DEFAULT_STUDENTS);
    const newStudent: Student = {
      StudentID: payload.StudentID,
      'Student Name': payload['Student Name'],
      Phone: payload.Phone,
      Eligible: payload.Eligible as 'Yes' | 'No',
      Winner: payload.Winner as 'Yes' | 'No',
    };

    const idx = students.findIndex((s) => String(s.StudentID ?? '').toLowerCase() === payload.StudentID.toLowerCase());
    if (idx !== -1) students[idx] = newStudent;
    else students.push(newStudent);
    setLocalData(LOCAL_STUDENTS_KEY, students);
    logLocalAction('N/A', 'Add Student', newStudent.StudentID, `Added student: ${newStudent['Student Name']}`);
    notifyLocalSync();

    // Firebase Firestore Sync
    firestoreService.setStudent(newStudent).catch((e) => {
      console.warn('Firebase setStudent sync failed:', e);
    });

    if (url) {
      sendAppsScriptRequest('addStudent', payload).catch((e) => {
        console.warn('Background addStudent sync failed:', e);
      });
    }

    return { success: true, message: 'Student saved successfully' };
  },

  async updateStudent(student: Student): Promise<ApiResponse> {
    const url = getStoredApiUrl();
    const cleanId = String(student.StudentID ?? '').trim();

    const students = getLocalData<Student[]>(LOCAL_STUDENTS_KEY, DEFAULT_STUDENTS);
    const index = students.findIndex(
      (s) => String(s.StudentID ?? '').toLowerCase() === cleanId.toLowerCase()
    );

    if (index !== -1) {
      students[index] = { ...student };
      setLocalData(LOCAL_STUDENTS_KEY, students);
      logLocalAction('N/A', 'Update Student', cleanId, 'Updated student details');
      notifyLocalSync();
    }

    // Firebase Firestore Sync
    firestoreService.setStudent(student).catch((e) => {
      console.warn('Firebase updateStudent sync failed:', e);
    });

    if (url) {
      sendAppsScriptRequest('updateStudent', student).catch((e) => {
        console.warn('Background updateStudent sync failed:', e);
      });
    }

    return { success: true, message: 'Student updated successfully' };
  },

  async deleteStudent(studentId: string): Promise<ApiResponse> {
    const url = getStoredApiUrl();
    const cleanId = String(studentId ?? '').trim();

    let students = getLocalData<Student[]>(LOCAL_STUDENTS_KEY, DEFAULT_STUDENTS);
    students = students.filter((s) => String(s.StudentID ?? '').toLowerCase() !== cleanId.toLowerCase());
    setLocalData(LOCAL_STUDENTS_KEY, students);
    logLocalAction('N/A', 'Delete Student', cleanId, 'Deleted student');
    notifyLocalSync();

    // Firebase Firestore Sync
    firestoreService.deleteStudent(cleanId).catch((e) => {
      console.warn('Firebase deleteStudent sync failed:', e);
    });

    if (url) {
      sendAppsScriptRequest('deleteStudent', { StudentID: cleanId }).catch((e) => {
        console.warn('Background deleteStudent sync failed:', e);
      });
    }

    return { success: true, message: 'Student deleted successfully' };
  },

  async importStudents(newStudents: Student[]): Promise<ApiResponse<{ added: number; duplicates: number }>> {
    const url = getStoredApiUrl();
    const students = getLocalData<Student[]>(LOCAL_STUDENTS_KEY, DEFAULT_STUDENTS);
    const existingIds = new Set(students.map((s) => String(s.StudentID ?? '').toLowerCase()));

    const toAdd: Student[] = [];
    let duplicateCount = 0;

    for (const st of newStudents) {
      const stId = String(st.StudentID ?? '').toLowerCase();
      if (!stId || existingIds.has(stId)) {
        duplicateCount++;
      } else {
        existingIds.add(stId);
        toAdd.push(st);
      }
    }

    if (toAdd.length === 0) {
      return {
        success: true,
        message: `Import complete. ${duplicateCount} duplicates skipped.`,
        data: { added: 0, duplicates: duplicateCount },
      };
    }

    // Instantly update local storage in 0ms
    const updatedStudents = [...students, ...toAdd];
    setLocalData(LOCAL_STUDENTS_KEY, updatedStudents);
    notifyLocalSync();

    // Batch upload directly into Firebase Firestore!
    firestoreService.batchSetStudents(toAdd).catch((e) => {
      console.warn('Firebase batchSetStudents sync failed:', e);
    });

    // Send single batch HTTP request in background if connected to Google Sheets!
    if (url) {
      sendAppsScriptRequest<{ added: number; duplicates: number }>('batchAddStudents', {
        students: toAdd,
      }).catch((e) => {
        console.warn('Background batch import sync failed, saved locally:', e);
      });
    }

    return {
      success: true,
      message: `Imported ${toAdd.length} students (${duplicateCount} duplicates skipped)`,
      data: { added: toAdd.length, duplicates: duplicateCount },
    };
  },

  async createScholarship(
    sch: Omit<Scholarship, 'ScholarshipID' | 'CreatedDate'>
  ): Promise<ApiResponse<Scholarship>> {
    const url = getStoredApiUrl();
    const scholarships = getLocalData<Scholarship[]>(LOCAL_SCHOLARSHIPS_KEY, DEFAULT_SCHOLARSHIPS);
    const newSch: Scholarship = {
      ScholarshipID: 'SCH' + String(Date.now()).slice(-6),
      'Scholarship Name': sch['Scholarship Name'],
      Description: sch.Description || '',
      Prize: sch.Prize || '$0',
      'Number of Winners': Number(sch['Number of Winners'] || 1),
      Status: sch.Status || 'Active',
      CreatedDate: new Date().toISOString().split('T')[0],
    };

    scholarships.push(newSch);
    setLocalData(LOCAL_SCHOLARSHIPS_KEY, scholarships);
    logLocalAction(newSch.ScholarshipID, 'Create Scholarship', 'N/A', `Created scholarship: ${newSch['Scholarship Name']}`);
    notifyLocalSync();

    // Firebase Firestore Sync
    firestoreService.setScholarship(newSch).catch((e) => {
      console.warn('Firebase setScholarship sync failed:', e);
    });

    if (url) {
      sendAppsScriptRequest<Scholarship>('createScholarship', sch).catch((e) => {
        console.warn('Background createScholarship sync failed:', e);
      });
    }

    return { success: true, message: 'Scholarship created successfully', data: newSch };
  },

  async updateScholarship(sch: Scholarship): Promise<ApiResponse> {
    const url = getStoredApiUrl();
    const scholarships = getLocalData<Scholarship[]>(LOCAL_SCHOLARSHIPS_KEY, DEFAULT_SCHOLARSHIPS);
    const index = scholarships.findIndex((s) => s.ScholarshipID === sch.ScholarshipID);

    if (index !== -1) {
      scholarships[index] = { ...sch };
      setLocalData(LOCAL_SCHOLARSHIPS_KEY, scholarships);
      logLocalAction(sch.ScholarshipID, 'Update Scholarship', 'N/A', 'Updated scholarship details');
      notifyLocalSync();
    }

    // Firebase Firestore Sync
    firestoreService.setScholarship(sch).catch((e) => {
      console.warn('Firebase updateScholarship sync failed:', e);
    });

    if (url) {
      sendAppsScriptRequest('updateScholarship', sch).catch((e) => {
        console.warn('Background updateScholarship sync failed:', e);
      });
    }

    return { success: true, message: 'Scholarship updated successfully' };
  },

  async deleteScholarship(scholarshipId: string): Promise<ApiResponse> {
    const url = getStoredApiUrl();
    let scholarships = getLocalData<Scholarship[]>(LOCAL_SCHOLARSHIPS_KEY, DEFAULT_SCHOLARSHIPS);
    scholarships = scholarships.filter((s) => s.ScholarshipID !== scholarshipId);
    setLocalData(LOCAL_SCHOLARSHIPS_KEY, scholarships);
    logLocalAction(scholarshipId, 'Delete Scholarship', 'N/A', 'Deleted scholarship');
    notifyLocalSync();

    // Firebase Firestore Sync
    firestoreService.deleteScholarship(scholarshipId).catch((e) => {
      console.warn('Firebase deleteScholarship sync failed:', e);
    });

    if (url) {
      sendAppsScriptRequest('deleteScholarship', { ScholarshipID: scholarshipId }).catch((e) => {
        console.warn('Background deleteScholarship sync failed:', e);
      });
    }

    return { success: true, message: 'Scholarship deleted successfully' };
  },

  /**
   * TRANSACTION-SAFE RANDOM SELECTION
   */
  async startDraw(scholarshipId: string, preferredStudentId?: string): Promise<ApiResponse<Winner>> {
    // Local-First Execution for 0ms Instant Responsiveness
    const scholarships = getLocalData<Scholarship[]>(LOCAL_SCHOLARSHIPS_KEY, DEFAULT_SCHOLARSHIPS);
    const sch = scholarships.find((s) => s.ScholarshipID === scholarshipId);

    if (!sch) {
      return { success: false, message: 'Scholarship not found' };
    }

    if (!isActiveSch(sch.Status)) {
      return { success: false, message: 'Scholarship is not active' };
    }

    const winners = deduplicateWinners(getLocalData<Winner[]>(LOCAL_WINNERS_KEY, []));
    const currentWinnersCount = winners.filter((w) => w.ScholarshipID === scholarshipId).length;

    if (currentWinnersCount >= sch['Number of Winners']) {
      return {
        success: false,
        message: 'Maximum number of winners already selected for this scholarship',
      };
    }

    // Filter Eligible & Winner = No (and ensure not already in winners table)
    const winnerStudentIds = new Set(
      winners.map((w) => String(w.StudentID ?? '').trim().toLowerCase())
    );

    const students = getLocalData<Student[]>(LOCAL_STUDENTS_KEY, DEFAULT_STUDENTS);
    const eligibleCandidates = students.filter((s) => {
      const stId = String(s.StudentID ?? '').trim().toLowerCase();
      return isYes(s.Eligible) && isNo(s.Winner) && !winnerStudentIds.has(stId);
    });

    if (eligibleCandidates.length === 0) {
      return { success: false, message: 'No eligible students available.' };
    }

    // Pick preferred student or random candidate
    let selectedStudent: Student | undefined;
    if (preferredStudentId) {
      selectedStudent = eligibleCandidates.find(
        (s) => String(s.StudentID).trim().toLowerCase() === String(preferredStudentId).trim().toLowerCase()
      );
    }
    if (!selectedStudent) {
      const randomIndex = Math.floor(Math.random() * eligibleCandidates.length);
      selectedStudent = eligibleCandidates[randomIndex];
    }

    // Unmark any previously deleted key for this student so new draw is valid
    unmarkDeletedWinnerKey(selectedStudent.StudentID, sch.ScholarshipID);

    // Mark Winner = Yes in Students table
    const targetIndex = students.findIndex((s) => s.StudentID === selectedStudent!.StudentID);
    if (targetIndex !== -1) {
      students[targetIndex].Winner = 'Yes';
      setLocalData(LOCAL_STUDENTS_KEY, students);
    }

    // Save Winner Record
    const now = new Date();
    const drawID = 'DRAW' + String(Date.now()).slice(-8);
    const drawDate = now.toISOString().split('T')[0];
    const drawTime = now.toTimeString().split(' ')[0];

    const winnerObj: Winner = {
      DrawID: drawID,
      ScholarshipID: sch.ScholarshipID,
      'Scholarship Name': sch['Scholarship Name'],
      StudentID: selectedStudent.StudentID,
      'Student Name': selectedStudent['Student Name'],
      Phone: selectedStudent.Phone,
      Prize: sch.Prize,
      DrawDate: drawDate,
      DrawTime: drawTime,
      DrawBy: 'Admin System',
      Claimed: 'No',
    };

    const updatedWinners = deduplicateWinners([...winners, winnerObj]);
    setLocalData(LOCAL_WINNERS_KEY, updatedWinners);

    // If campaign complete, update status
    if (currentWinnersCount + 1 >= sch['Number of Winners']) {
      const schIdx = scholarships.findIndex((s) => s.ScholarshipID === scholarshipId);
      if (schIdx !== -1) {
        scholarships[schIdx].Status = 'Completed';
        setLocalData(LOCAL_SCHOLARSHIPS_KEY, scholarships);
      }
    }

    logLocalAction(
      sch.ScholarshipID,
      'Winner Selected',
      selectedStudent.StudentID,
      `Selected winner: ${selectedStudent['Student Name']}`
    );
    notifyLocalSync();

    // Sync to Firebase Firestore in real-time
    firestoreService.addWinner(winnerObj).catch((e) => {
      console.warn('Firebase addWinner sync failed:', e);
    });
    firestoreService.setStudent(students[targetIndex]).catch((e) => {
      console.warn('Firebase update student winner status sync failed:', e);
    });
    if (currentWinnersCount + 1 >= sch['Number of Winners']) {
      const schIdx = scholarships.findIndex((s) => s.ScholarshipID === scholarshipId);
      if (schIdx !== -1) {
        firestoreService.setScholarship(scholarships[schIdx]).catch((e) => {
          console.warn('Firebase update scholarship completed status sync failed:', e);
        });
      }
    }

    // Sync to Google Sheets in background
    const url = getStoredApiUrl();
    if (url) {
      sendAppsScriptRequest<Winner>('startDraw', {
        ScholarshipID: scholarshipId,
        StudentID: selectedStudent.StudentID,
      }).catch((e) => {
        console.warn('Sync draw to Google Sheets failed:', e);
      });
    }

    return {
      success: true,
      message: 'Winner selected successfully',
      data: winnerObj,
    };
  },

  async resetWinner(studentId: string, drawId?: string, scholarshipId?: string): Promise<ApiResponse> {
    const url = getStoredApiUrl();
    const cleanId = String(studentId ?? '').trim();
    const cleanLower = cleanId.toLowerCase();
    const schKey = scholarshipId ? `${cleanLower}_${String(scholarshipId).trim().toLowerCase()}` : cleanLower;

    // Track deleted key locally so background fetches won't resurrect it
    addDeletedWinnerKeys([cleanLower, schKey, drawId || '']);

    // 1. Update local winners
    let winners = getLocalData<Winner[]>(LOCAL_WINNERS_KEY, []);
    const winnerToDelete = winners.find((w) => {
      const stId = String(w.StudentID ?? '').trim().toLowerCase();
      const schId = String(w.ScholarshipID ?? '').trim().toLowerCase();
      if (stId === cleanLower && (!scholarshipId || schId === String(scholarshipId).trim().toLowerCase())) {
        return true;
      }
      if (drawId && String(w.DrawID ?? '').trim() === String(drawId).trim()) {
        return true;
      }
      return false;
    });

    winners = winners.filter((w) => {
      const stId = String(w.StudentID ?? '').trim().toLowerCase();
      const schId = String(w.ScholarshipID ?? '').trim().toLowerCase();
      if (stId === cleanLower && (!scholarshipId || schId === String(scholarshipId).trim().toLowerCase())) {
        return false;
      }
      if (drawId && String(w.DrawID ?? '').trim() === String(drawId).trim()) {
        return false;
      }
      return true;
    });
    setLocalData(LOCAL_WINNERS_KEY, winners);

    // Firebase Firestore Sync
    if (winnerToDelete) {
      firestoreService.deleteWinner(winnerToDelete.DrawID).catch((e) => {
        console.warn('Firebase deleteWinner sync failed:', e);
      });
    }

    // 2. Update student status if student has no other active winner records
    const remainingWinnerStudentIds = new Set(
      winners.map((w) => String(w.StudentID ?? '').trim().toLowerCase())
    );
    const students = getLocalData<Student[]>(LOCAL_STUDENTS_KEY, DEFAULT_STUDENTS);
    const stIdx = students.findIndex((s) => String(s.StudentID ?? '').trim().toLowerCase() === cleanLower);
    if (stIdx !== -1) {
      students[stIdx].Winner = remainingWinnerStudentIds.has(cleanLower) ? 'Yes' : 'No';
      setLocalData(LOCAL_STUDENTS_KEY, students);
      firestoreService.setStudent(students[stIdx]).catch((e) => {
        console.warn('Firebase reset student winner status failed:', e);
      });
    }

    // 3. Reactivate scholarship if under winner capacity
    if (scholarshipId) {
      const scholarships = getLocalData<Scholarship[]>(LOCAL_SCHOLARSHIPS_KEY, DEFAULT_SCHOLARSHIPS);
      const schIdx = scholarships.findIndex((s) => s.ScholarshipID === scholarshipId);
      if (schIdx !== -1) {
        const schWinnersCount = winners.filter((w) => w.ScholarshipID === scholarshipId).length;
        if (schWinnersCount < scholarships[schIdx]['Number of Winners']) {
          scholarships[schIdx].Status = 'Active';
          setLocalData(LOCAL_SCHOLARSHIPS_KEY, scholarships);
          firestoreService.setScholarship(scholarships[schIdx]).catch((e) => {
            console.warn('Firebase reactivate scholarship status failed:', e);
          });
        }
      }
    }

    logLocalAction(scholarshipId || 'N/A', 'Reset Winner', cleanId, 'Reset winner status');
    notifyLocalSync();

    if (url) {
      sendAppsScriptRequest('resetWinner', {
        StudentID: cleanId,
        DrawID: drawId,
        ScholarshipID: scholarshipId,
      }).catch((e) => {
        console.warn('resetWinner sync failed:', e);
      });
    }

    return { success: true, message: 'Winner reset successfully' };
  },

  async resetAllWinners(scholarshipId?: string): Promise<ApiResponse> {
    const url = getStoredApiUrl();
    const cleanSchId = String(scholarshipId ?? '').trim();
    const isResetAll = !scholarshipId || cleanSchId.toUpperCase() === 'ALL';

    const winners = getLocalData<Winner[]>(LOCAL_WINNERS_KEY, []);
    const keysToDelete: string[] = [];
    let remainingWinners: Winner[] = [];

    if (isResetAll) {
      localStorage.setItem('rsss_reset_all_time', String(Date.now()));
      winners.forEach((w) => {
        const stId = String(w.StudentID ?? '').trim().toLowerCase();
        const schId = String(w.ScholarshipID ?? '').trim().toLowerCase();
        keysToDelete.push(stId, `${stId}_${schId}`, String(w.DrawID ?? '').trim().toLowerCase());
        firestoreService.deleteWinner(w.DrawID).catch(() => {});
      });
      remainingWinners = [];
    } else {
      winners.forEach((w) => {
        const stId = String(w.StudentID ?? '').trim().toLowerCase();
        const schId = String(w.ScholarshipID ?? '').trim().toLowerCase();
        if (schId === cleanSchId.toLowerCase()) {
          keysToDelete.push(stId, `${stId}_${schId}`, String(w.DrawID ?? '').trim().toLowerCase());
          firestoreService.deleteWinner(w.DrawID).catch(() => {});
        } else {
          remainingWinners.push(w);
        }
      });
    }

    const students = getLocalData<Student[]>(LOCAL_STUDENTS_KEY, DEFAULT_STUDENTS);
    if (isResetAll) {
      students.forEach((s) => {
        const stId = String(s.StudentID ?? '').trim().toLowerCase();
        if (stId) keysToDelete.push(stId);
        s.Winner = 'No';
        firestoreService.setStudent(s).catch(() => {});
      });
    } else {
      const remainingWinnerStudentIds = new Set(
        remainingWinners.map((w) => String(w.StudentID ?? '').trim().toLowerCase())
      );
      students.forEach((s) => {
        const stId = String(s.StudentID ?? '').trim().toLowerCase();
        if (!remainingWinnerStudentIds.has(stId)) {
          s.Winner = 'No';
          firestoreService.setStudent(s).catch(() => {});
        }
      });
    }

    addDeletedWinnerKeys(keysToDelete);
    setLocalData(LOCAL_WINNERS_KEY, remainingWinners);
    setLocalData(LOCAL_STUDENTS_KEY, students);

    // Re-activate scholarship
    const scholarships = getLocalData<Scholarship[]>(LOCAL_SCHOLARSHIPS_KEY, DEFAULT_SCHOLARSHIPS);
    scholarships.forEach((sch) => {
      if (isResetAll || String(sch.ScholarshipID ?? '').trim().toLowerCase() === cleanSchId.toLowerCase()) {
        sch.Status = 'Active';
        firestoreService.setScholarship(sch).catch(() => {});
      }
    });
    setLocalData(LOCAL_SCHOLARSHIPS_KEY, scholarships);

    logLocalAction(isResetAll ? 'ALL' : cleanSchId, 'Reset All Winners', 'N/A', 'Reset all winners');
    notifyLocalSync();

    if (url) {
      sendAppsScriptRequest('resetAllWinners', { ScholarshipID: isResetAll ? 'ALL' : cleanSchId }).catch((e) => {
        console.warn('resetAllWinners sync failed:', e);
      });
    }

    return { success: true, message: 'All winners reset successfully' };
  },

  // Toggle Winner Coupon Claim / Reward Pickup Status
  async toggleWinnerClaimed(
    drawId: string,
    claimed: 'Yes' | 'No',
    claimedBy = 'Staff Admin',
    claimNotes = ''
  ): Promise<ApiResponse<Winner>> {
    const winners = getLocalData<Winner[]>(LOCAL_WINNERS_KEY, []);
    const cleanDrawId = String(drawId ?? '').trim();
    const idx = winners.findIndex((w) => w.DrawID === cleanDrawId);

    if (idx === -1) {
      return { success: false, message: 'Winner record not found' };
    }

    const now = new Date();
    const claimDate = now.toISOString().split('T')[0];
    const claimTime = now.toTimeString().split(' ')[0];

    const updatedWinner: Winner = {
      ...winners[idx],
      Claimed: claimed,
    };

    if (claimed === 'Yes') {
      updatedWinner.ClaimedDate = winners[idx].ClaimedDate || claimDate;
      updatedWinner.ClaimedTime = winners[idx].ClaimedTime || claimTime;
      updatedWinner.ClaimedBy = claimedBy || 'Staff Admin';
      if (claimNotes || winners[idx].ClaimNotes) {
        updatedWinner.ClaimNotes = claimNotes || winners[idx].ClaimNotes;
      }
    } else {
      delete updatedWinner.ClaimedDate;
      delete updatedWinner.ClaimedTime;
      delete updatedWinner.ClaimedBy;
      delete updatedWinner.ClaimNotes;
    }

    winners[idx] = updatedWinner;
    setLocalData(LOCAL_WINNERS_KEY, winners);

    const actionTitle = claimed === 'Yes' ? 'Reward Claimed' : 'Reward Claim Reverted';
    logLocalAction(
      updatedWinner.ScholarshipID,
      actionTitle,
      updatedWinner.StudentID,
      `Student ${updatedWinner['Student Name']} (${updatedWinner.StudentID}) marked as ${claimed === 'Yes' ? 'CLAIMED / PICKED UP' : 'UNCLAIMED'}`
    );
    notifyLocalSync();

    // Sync to Firestore
    firestoreService.addWinner(updatedWinner).catch((e) => {
      console.warn('Firebase update winner claim status failed:', e);
    });

    return {
      success: true,
      message: claimed === 'Yes' ? 'Reward pickup recorded successfully' : 'Reward pickup reverted',
      data: updatedWinner,
    };
  },

  // Lookup winner record by coupon code, student ID, student name, or phone
  verifyCouponOrStudent(query: string): { found: boolean; winner?: Winner; message?: string } {
    const q = String(query ?? '').trim().toLowerCase();
    if (!q) return { found: false, message: 'Please enter a coupon code or student ID' };

    const winners = getLocalData<Winner[]>(LOCAL_WINNERS_KEY, []);

    // Clean query variants (e.g. REF-STU001-01 -> STU001)
    const cleanedQ = q.replace(/^ref-/i, '').replace(/-\d+$/, '').trim();

    const matched = winners.find((w) => {
      const studentId = String(w.StudentID ?? '').toLowerCase().trim();
      const studentName = String(w['Student Name'] ?? '').toLowerCase().trim();
      const drawId = String(w.DrawID ?? '').toLowerCase().trim();
      const phone = String(w.Phone ?? '').toLowerCase().trim();
      const autoCode = `ref-${studentId}-${w.DrawID ? w.DrawID.slice(-2).toLowerCase() : '01'}`;

      return (
        studentId === q ||
        studentId === cleanedQ ||
        drawId === q ||
        autoCode === q ||
        autoCode.includes(q) ||
        (phone && phone === q) ||
        studentName === q ||
        studentName.includes(q)
      );
    });

    if (matched) {
      return { found: true, winner: matched };
    }

    return { found: false, message: 'No winner record found' };
  },

  async updateSettings(settingsData: Partial<Settings>): Promise<ApiResponse> {
    const url = getStoredApiUrl();

    const current = getLocalData<Settings>(LOCAL_SETTINGS_KEY, DEFAULT_SETTINGS);
    const updated = { ...current, ...settingsData };
    setLocalData(LOCAL_SETTINGS_KEY, updated);

    // Firebase Firestore Sync
    firestoreService.setSettings(updated).catch((e) => {
      console.warn('Firebase setSettings sync failed:', e);
    });

    if (url) {
      sendAppsScriptRequest('updateSettings', settingsData).catch((e) => {
        console.warn('Background updateSettings sync failed:', e);
      });
    }

    return { success: true, message: 'Settings saved successfully' };
  },

  // One-click manual cloud synchronization
  async syncAllToFirestore(): Promise<ApiResponse> {
    try {
      const current = this.getLocalAllData();
      await firestoreService.batchSetStudents(current.students);
      for (const sch of current.scholarships) {
        await firestoreService.setScholarship(sch);
      }
      await firestoreService.batchAddWinners(current.winners);
      await firestoreService.setSettings(current.settings);
      return { success: true, message: `Successfully synced ${current.students.length} students and ${current.winners.length} winners to Firebase Firestore!` };
    } catch (e: any) {
      return { success: false, message: e.message || 'Failed to sync to Firebase' };
    }
  },

  async testFirestoreConnection(): Promise<boolean> {
    return testFirestoreConnection();
  },

  subscribeToRealtimeFirestore(
    onUpdate: (data: {
      students: Student[];
      scholarships: Scholarship[];
      winners: Winner[];
      settings?: Settings;
    }) => void
  ): () => void {
    return firestoreService.subscribeToAll(onUpdate);
  },
};
