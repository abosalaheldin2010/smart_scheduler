
import { User, UserRole, Teacher, CredentialLog, Permission } from '../types';

const USERS_KEY = 'smart_scheduler_users';
const CURRENT_USER_KEY = 'smart_scheduler_current_user';
const CREDENTIAL_LOGS_KEY = 'smart_scheduler_credential_logs';

const ALL_PERMISSIONS: Permission[] = [
  'MANAGE_SETTINGS', 'MANAGE_USERS', 'MANAGE_ASSIGNMENTS', 
  'VIEW_ASSIGNMENTS', 'MANAGE_SUBSTITUTIONS', 'VIEW_ALL_SCHEDULES', 
  'EDIT_SCHEDULE', 'SEND_BROADCAST'
];

const TEACHER_PERMISSIONS: Permission[] = [
  'VIEW_ASSIGNMENTS'
];

// Mock initial data if storage is empty
const INITIAL_ADMIN: User = {
  id: 'admin1',
  name: 'مدير النظام',
  email: 'admin@school.com',
  password: '123',
  role: UserRole.ADMIN,
  avatar: 'https://ui-avatars.com/api/?name=Admin&background=0D8ABC&color=fff',
  notificationPreferences: {
    scheduleUpdates: true,
    assignmentChanges: true,
    systemUpdates: true
  },
  permissions: ALL_PERMISSIONS
};

const INITIAL_TEACHER: Teacher = {
  id: 't_demo',
  name: 'معلم تجريبي',
  email: 'teacher@school.com',
  password: '123',
  role: UserRole.TEACHER,
  avatar: 'https://ui-avatars.com/api/?name=Teacher+Demo&background=random',
  subject: 'رياضيات',
  status: 'ORIGINAL',
  supervisionType: 'SPECIAL',
  officialQuota: 18,
  unavailableDays: [],
  isLocked: false,
  notificationPreferences: {
    scheduleUpdates: true,
    assignmentChanges: true,
    systemUpdates: true
  },
  permissions: TEACHER_PERMISSIONS
};

export const authService = {
  init: () => {
    if (!localStorage.getItem(USERS_KEY)) {
      localStorage.setItem(USERS_KEY, JSON.stringify([INITIAL_ADMIN, INITIAL_TEACHER]));
    }
    if (!localStorage.getItem(CREDENTIAL_LOGS_KEY)) {
      localStorage.setItem(CREDENTIAL_LOGS_KEY, JSON.stringify([]));
    }
  },

  register: (userData: Partial<Teacher> & { password: string, role: UserRole }): User => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    
    if (users.find((u: User) => u.email === userData.email)) {
      throw new Error('البريد الإلكتروني مسجل مسبقاً');
    }

    // Default Permissions based on role
    let defaultPerms: Permission[] = [];
    if (userData.role === UserRole.ADMIN) {
      defaultPerms = ALL_PERMISSIONS;
    } else {
      defaultPerms = TEACHER_PERMISSIONS;
    }

    // Create the user object with a flexible type initially to handle optional/partial fields before validation
    const rawUser: any = {
      id: `u${Date.now()}`,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.name || 'User')}&background=random`,
      notificationPreferences: {
        scheduleUpdates: true,
        assignmentChanges: true,
        systemUpdates: true
      },
      permissions: defaultPerms,
      ...userData
    };

    if (rawUser.role === UserRole.TEACHER) {
        // Ensure teacher defaults
        rawUser.supervisionType = rawUser.supervisionType || 'SPECIAL';
        rawUser.status = rawUser.status || 'ORIGINAL';
        rawUser.officialQuota = rawUser.officialQuota || 18;
        rawUser.unavailableDays = rawUser.unavailableDays || [];
        rawUser.isLocked = false;
        rawUser.subject = rawUser.subject || 'عام';
    }

    const newUser = rawUser as User;
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    
    // Log initial credential
    authService.logCredential(newUser.id, newUser.email, userData.password, "تم الإنشاء عند التسجيل");

    return newUser;
  },

  updateCredentials: (userId: string, email: string, password: string, note: string = "تحديث يدوي"): void => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const index = users.findIndex((u: User) => u.id === userId);
    
    if (index === -1) throw new Error('المستخدم غير موجود');
    
    // Check if email taken by ANOTHER user
    const existing = users.find((u: User) => u.email === email && u.id !== userId);
    if (existing) throw new Error('اسم المستخدم/البريد مستخدم بالفعل');

    users[index] = { ...users[index], email, password };
    localStorage.setItem(USERS_KEY, JSON.stringify(users));

    // Log the change
    authService.logCredential(userId, email, password, note);
  },

  logCredential: (userId: string, username: string, pass: string, note: string) => {
    const logs: CredentialLog[] = JSON.parse(localStorage.getItem(CREDENTIAL_LOGS_KEY) || '[]');
    logs.unshift({
      id: Date.now().toString() + Math.random(),
      userId,
      username,
      password: pass,
      generatedAt: new Date().toISOString(),
      note
    });
    localStorage.setItem(CREDENTIAL_LOGS_KEY, JSON.stringify(logs));
  },

  getCredentialLogs: (userId: string): CredentialLog[] => {
    const logs: CredentialLog[] = JSON.parse(localStorage.getItem(CREDENTIAL_LOGS_KEY) || '[]');
    return logs.filter(log => log.userId === userId);
  },

  login: (email: string, pass: string): User => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const user = users.find((u: User) => u.email === email && u.password === pass);
    
    if (!user) {
      throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة');
    }

    // Migration: ensure user has permissions array if old data
    if (!user.permissions) {
       user.permissions = user.role === UserRole.ADMIN ? ALL_PERMISSIONS : TEACHER_PERMISSIONS;
    }

    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    return user;
  },

  loginWithQr: (qrData: string): User => {
    try {
      const decoded = JSON.parse(qrData);
      if (!decoded.email || !decoded.password) throw new Error("Invalid QR");
      return authService.login(decoded.email, decoded.password);
    } catch (e) {
      throw new Error('رمز QR غير صالح أو البيانات تالفة');
    }
  },

  logout: () => {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  getCurrentUser: (): User | null => {
    const stored = localStorage.getItem(CURRENT_USER_KEY);
    return stored ? JSON.parse(stored) : null;
  },

  getAllTeachers: (): Teacher[] => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    return users.filter((u: User) => u.role === UserRole.TEACHER) as Teacher[];
  },

  updateUser: (updatedUser: User): void => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const index = users.findIndex((u: User) => u.id === updatedUser.id);
    if (index !== -1) {
      users[index] = { ...users[index], ...updatedUser };
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      
      // Update current user if it's the same
      const currentUser = authService.getCurrentUser();
      if (currentUser && currentUser.id === updatedUser.id) {
         localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(users[index]));
      }
    }
  }
};
