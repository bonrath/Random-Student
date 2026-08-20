export type Language = 'km' | 'en';

export type ScholarshipStatus = 'Active' | 'Inactive' | 'Completed';

export interface Student {
  StudentID: string;
  'Student Name': string;
  Phone: string;
  Eligible: 'Yes' | 'No';
  Winner: 'Yes' | 'No';
}

export interface Scholarship {
  ScholarshipID: string;
  'Scholarship Name': string;
  Description: string;
  Prize: string;
  'Number of Winners': number;
  Status: ScholarshipStatus;
  CreatedDate: string;
}

export interface Winner {
  DrawID: string;
  ScholarshipID: string;
  'Scholarship Name': string;
  StudentID: string;
  'Student Name': string;
  Phone: string;
  Prize: string;
  DrawDate: string;
  DrawTime: string;
  DrawBy: string;
  Claimed?: 'Yes' | 'No';
  ClaimedDate?: string;
  ClaimedTime?: string;
  ClaimedBy?: string;
  ClaimNotes?: string;
}

export interface Settings {
  ApplicationName: string;
  DefaultLanguage: Language;
  AnimationDuration: number; // in seconds
  EnableSound: 'Yes' | 'No';
  EnableConfetti: 'Yes' | 'No';
  ApiUrl: string;
}

export interface DrawLog {
  LogID: string;
  ScholarshipID: string;
  Action: string;
  StudentID: string;
  Details: string;
  Date: string;
  Time: string;
}

export interface DashboardStats {
  totalStudents: number;
  eligibleStudents: number;
  totalWinners: number;
  remainingEligible: number;
  activeScholarships: number;
  completedScholarships: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

export type ActivePage =
  | 'dashboard'
  | 'draw'
  | 'students'
  | 'scholarships'
  | 'winners'
  | 'reports'
  | 'settings'
  | 'drawResults';

export function cleanKhmerText(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // Remove zero-width spaces & BOM
    .trim();
}

export function isYes(val: any): boolean {
  if (val === true || val === 1) return true;
  const str = cleanKhmerText(val).toLowerCase();
  return (
    str === 'yes' ||
    str === 'y' ||
    str === 'true' ||
    str === '1' ||
    str === 'បាទ/ចាស' ||
    str === 'បាទ' ||
    str === 'ចាស' ||
    str === 'មានសិទ្ធិ' ||
    str === 'មាន' ||
    str === 'ឈ្នះ' ||
    str === 'ពិត' ||
    str === 'ok' ||
    str === 'pass'
  );
}

export function isNo(val: any): boolean {
  if (val === false || val === 0 || val === null || val === undefined) return true;
  const str = cleanKhmerText(val).toLowerCase();
  return (
    str === 'no' ||
    str === 'n' ||
    str === 'false' ||
    str === '0' ||
    str === '' ||
    str === 'ទេ' ||
    str === 'គ្មានសិទ្ធិ' ||
    str === 'គ្មាន' ||
    str === 'មិនទាន់ឈ្នះ' ||
    str === 'មិនពិត' ||
    str === 'អត់' ||
    str === 'fail'
  );
}

export function isActiveSch(status: any): boolean {
  const str = String(status ?? '').trim().toLowerCase();
  return str === 'active' || str === 'សកម្ម';
}

export function isCompletedSch(status: any): boolean {
  const str = String(status ?? '').trim().toLowerCase();
  return str === 'completed' || str === 'បានបញ្ចប់';
}
