

export enum UserRole {
  ADMIN = 'ADMIN',
  TEACHER = 'TEACHER'
}

export type Permission = 
  | 'MANAGE_SETTINGS'       // إدارة الإعدادات العامة
  | 'MANAGE_USERS'          // إدارة المستخدمين
  | 'MANAGE_ASSIGNMENTS'    // تعديل الإسناد والنصاب
  | 'VIEW_ASSIGNMENTS'      // رؤية الإسناد فقط
  | 'MANAGE_SUBSTITUTIONS'  // إدارة حصص الاحتياطي (للمشرفين)
  | 'VIEW_ALL_SCHEDULES'    // رؤية جداول جميع المعلمين (للمشرفين)
  | 'EDIT_SCHEDULE'         // تعديل الجدول (للمسؤولين)
  | 'SEND_BROADCAST';       // إرسال تعاميم

export type TeacherStatus = 'ORIGINAL' | 'SECONDED' | 'RETIRED' | 'WAGE'; // أساسي، منتدب، معاش، بالأجر

export interface AnnouncementCategory {
  id: string;
  label: string;
  color: 'blue' | 'red' | 'green' | 'amber' | 'purple' | 'teal' | 'indigo';
  isDefault?: boolean;
}

export type ThemeColor = 'OCEAN' | 'NATURE' | 'ROYAL' | 'SUNSET' | 'ROSE' | 'SLATE';

export interface AppSettings {
  schoolName: string;
  weekStartDay: 'SATURDAY' | 'SUNDAY';
  workDaysCount: number; // e.g. 5 or 6
  dayStartTime: string;
  periodDuration: number;
  breakDuration: number;
  periodsPerDay: number;
  announcementCategories: AnnouncementCategory[];
  themeColor: ThemeColor;
}

export interface NotificationPreferences {
  scheduleUpdates: boolean;
  assignmentChanges: boolean;
  systemUpdates: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string; // In a real app, never store plain text
  avatar?: string;
  notificationPreferences?: NotificationPreferences;
  permissions?: Permission[]; // Granular permissions
}

export interface CredentialLog {
  id: string;
  userId: string;
  username: string;
  password: string;
  generatedAt: string;
  note?: string; // e.g. "Auto-generated" or "Manual update"
}

export interface Teacher extends User {
  subject: string; // Main subject specialization
  supervisionType: 'GENERAL' | 'SPECIAL';
  status: TeacherStatus;
  officialQuota: number; // النصاب القانوني
  unavailableDays: number[];
  isLocked: boolean; // If true, schedule generation skips this teacher (freezes current slots)
  
  // Personal Profile Data
  phone?: string;
  bio?: string;
  qualification?: string;
  
  // Supervision Data
  supervisionDay?: string; // e.g. 'SUNDAY' - The day they supervise
}

export interface SchoolClass {
  id: string;
  name: string;
  gradeLevel: string;
  maxWeeklyPeriods: number; // النصاب الأسبوعي للفصل
}

export interface Subject {
  id: string;
  name: string;
  defaultWeeklyQuota: number; // النصاب الأسبوعي للمادة
}

export interface Period {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}

// The "Esnad" - Assigning a subject and class to a teacher with a target count
export interface Assignment {
  id: string;
  teacherId: string;
  classId: string;
  subjectId: string;
  targetWeeklyCount: number; // How many periods per week
  periodType?: 'SINGLE' | 'DOUBLE'; // Single period or Double block
}

export interface ScheduleItem {
  dayIndex: number;
  periodId: string;
  subject: string;
  className: string;
  room?: string;
  periodSpan: number;
  // Substitute Properties
  isSubstitute?: boolean;
  originalTeacherId?: string;
  originalTeacherName?: string;
}

export interface TeacherSchedule {
  teacherId: string;
  items: ScheduleItem[];
  lastUpdated: string;
  version: number;
}

export interface Notification {
  id: string;
  teacherId: string | 'ALL';
  message: string;
  timestamp: string;
  read: boolean;
  type: 'UPDATE' | 'INFO' | 'ALERT';
}

export interface ScheduleHistory {
  id: string;
  timestamp: string;
  teacherId: string;
  scheduleSnapshot: ScheduleItem[];
  adminNote?: string;
  madeBy?: string;
}

export interface Attachment {
  id: string;
  name: string;
  type: 'IMAGE' | 'FILE';
  url: string; // Base64 or URL
  size?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string; // 'ALL' for broadcast
  content: string;
  timestamp: string;
  read: boolean;
  attachments?: Attachment[];
}

export interface Announcement {
  id: string;
  content: string;
  type: string; // Changed from enum to string to support dynamic categories
  duration: number; // seconds
  order: number;
  isActive: boolean;
  createdAt: string;
}