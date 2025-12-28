

import React, { useState, useEffect, useMemo } from 'react';
import { 
  User, Teacher, SchoolClass, Subject, Assignment, TeacherSchedule, 
  AppSettings, ScheduleHistory, Notification, ChatMessage, UserRole, ScheduleItem, Period, Permission, Announcement, ThemeColor 
} from './types';
import { authService } from './services/authService';
import { 
  LayoutDashboard, CalendarRange, Table, Users, Repeat, MessageSquare, 
  FileBarChart, Settings, LogOut, Menu, Bell, X, UserCog, Palette 
} from 'lucide-react';

// Components
import { LoginPage } from './components/LoginPage';
import { RegisterPage } from './components/RegisterPage';
import { DashboardWidgets } from './components/DashboardWidgets';
import { TodayOverview } from './components/TodayOverview';
import { ScheduleEditor } from './components/ScheduleEditor';
import { MasterDailyView } from './components/MasterDailyView';
import { AssignmentsPanel } from './components/AssignmentsPanel';
import { SubstitutionsPanel } from './components/SubstitutionsPanel';
import { CommunicationHub } from './components/CommunicationHub';
import { ReportsPanel } from './components/ReportsPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { UserProfile } from './components/UserProfile';
import { NotificationPanel } from './components/Notifications';
import { UserManagement } from './components/UserManagement';
import { NewsTicker } from './components/NewsTicker';

// --- THEME CONFIGURATION ---
const THEMES: Record<ThemeColor, Record<string, string>> = {
  OCEAN: {
    '50': '#f0f9ff', '100': '#e0f2fe', '200': '#bae6fd', '300': '#7dd3fc', '400': '#38bdf8',
    '500': '#0ea5e9', '600': '#0284c7', '700': '#0369a1', '800': '#075985', '900': '#0c4a6e', '950': '#082f49'
  },
  NATURE: {
    '50': '#ecfdf5', '100': '#d1fae5', '200': '#a7f3d0', '300': '#6ee7b7', '400': '#34d399',
    '500': '#10b981', '600': '#059669', '700': '#047857', '800': '#065f46', '900': '#064e3b', '950': '#022c22'
  },
  ROYAL: {
    '50': '#f5f3ff', '100': '#ede9fe', '200': '#ddd6fe', '300': '#c4b5fd', '400': '#a78bfa',
    '500': '#8b5cf6', '600': '#7c3aed', '700': '#6d28d9', '800': '#5b21b6', '900': '#4c1d95', '950': '#2e1065'
  },
  SUNSET: {
    '50': '#fff7ed', '100': '#ffedd5', '200': '#fed7aa', '300': '#fdba74', '400': '#fb923c',
    '500': '#f97316', '600': '#ea580c', '700': '#c2410c', '800': '#9a3412', '900': '#7c2d12', '950': '#431407'
  },
  ROSE: {
    '50': '#fff1f2', '100': '#ffe4e6', '200': '#fecdd3', '300': '#fda4af', '400': '#fb7185',
    '500': '#f43f5e', '600': '#e11d48', '700': '#be123c', '800': '#9f1239', '900': '#881337', '950': '#4c0519'
  },
  SLATE: {
    '50': '#f8fafc', '100': '#f1f5f9', '200': '#e2e8f0', '300': '#cbd5e1', '400': '#94a3b8',
    '500': '#64748b', '600': '#475569', '700': '#334155', '800': '#1e293b', '900': '#0f172a', '950': '#020617'
  }
};

const DEFAULT_SETTINGS: AppSettings = {
  schoolName: 'المدرسة الثانوية النموذجية',
  weekStartDay: 'SUNDAY',
  workDaysCount: 5,
  dayStartTime: '07:30',
  periodDuration: 45,
  breakDuration: 15,
  periodsPerDay: 7,
  themeColor: 'OCEAN',
  announcementCategories: [
    { id: 'INFO', label: 'معلومة', color: 'blue', isDefault: true },
    { id: 'TIP', label: 'نصيحة', color: 'amber', isDefault: true },
    { id: 'CULTURE', label: 'ثقافة', color: 'purple', isDefault: true },
    { id: 'ALERT', label: 'تنبيه', color: 'red', isDefault: true },
  ]
};

const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  { id: '1', content: 'شرب الماء بانتظام يساعد على التركيز والنشاط.', type: 'TIP', duration: 8, order: 1, isActive: true, createdAt: '' },
  { id: '2', content: 'أول مدرسة نظامية في السعودية هي المدرسة الصولتية، تأسست عام 1290هـ.', type: 'CULTURE', duration: 10, order: 2, isActive: true, createdAt: '' },
  { id: '3', content: 'نرجو من جميع المعلمين تحديث سجل الدرجات قبل نهاية الأسبوع.', type: 'ALERT', duration: 12, order: 3, isActive: true, createdAt: '' },
  { id: '4', content: 'نظام "مسار" يدعم تطوير المناهج وفق رؤية المملكة 2030.', type: 'INFO', duration: 8, order: 4, isActive: true, createdAt: '' },
];

const generatePeriods = (s: AppSettings): Period[] => {
  const periods: Period[] = [];
  let currentMin = parseInt(s.dayStartTime.split(':')[0]) * 60 + parseInt(s.dayStartTime.split(':')[1]);

  for (let i = 1; i <= s.periodsPerDay; i++) {
    const startH = Math.floor(currentMin / 60);
    const startM = currentMin % 60;
    const start = `${startH.toString().padStart(2, '0')}:${startM.toString().padStart(2, '0')}`;
    
    currentMin += s.periodDuration;
    const endH = Math.floor(currentMin / 60);
    const endM = currentMin % 60;
    const end = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
    
    periods.push({ id: `p${i}`, name: `الحصة ${i}`, startTime: start, endTime: end });
    
    // Simple break logic: assuming a break after period 3 if specified
    if (i === 3 && s.breakDuration > 0) currentMin += s.breakDuration;
    else if (i < s.periodsPerDay) currentMin += 5; // 5 min transition
  }
  return periods;
};

const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const App: React.FC = () => {
  // --- Auth State ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authView, setAuthView] = useState<'LOGIN' | 'REGISTER'>('LOGIN');

  // --- App Data State ---
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('smart_scheduler_settings');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Ensure defaults for new fields
      if (!parsed.announcementCategories) parsed.announcementCategories = DEFAULT_SETTINGS.announcementCategories;
      if (!parsed.schoolName) parsed.schoolName = DEFAULT_SETTINGS.schoolName;
      if (!parsed.themeColor) parsed.themeColor = DEFAULT_SETTINGS.themeColor;
      return parsed;
    }
    return DEFAULT_SETTINGS;
  });

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    const saved = localStorage.getItem('smart_scheduler_announcements');
    return saved ? JSON.parse(saved) : DEFAULT_ANNOUNCEMENTS;
  });
  
  const [schedules, setSchedules] = useState<TeacherSchedule[]>(() => {
    const saved = localStorage.getItem('smart_scheduler_data');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [history, setHistory] = useState<ScheduleHistory[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [saveStatus, setSaveStatus] = useState<'SAVED' | 'SAVING'>('SAVED');

  // --- UI State ---
  const [currentView, setCurrentView] = useState('DASHBOARD');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  // --- Date Sync State ---
  const [currentDate, setCurrentDate] = useState(new Date());

  // --- Theme Application Effect ---
  useEffect(() => {
    const theme = THEMES[settings.themeColor] || THEMES.OCEAN;
    const root = document.documentElement;
    
    Object.keys(theme).forEach(key => {
       root.style.setProperty(`--color-primary-${key}`, theme[key]);
    });
  }, [settings.themeColor]);

  // --- Effects ---
  useEffect(() => {
    authService.init();
    const user = authService.getCurrentUser();
    if (user) setCurrentUser(user);
    
    const storedTeachers = authService.getAllTeachers();
    if (storedTeachers.length > 0) setTeachers(storedTeachers);

    // Sync date every minute
    const dateTimer = setInterval(() => setCurrentDate(new Date()), 60000);
    return () => clearInterval(dateTimer);
  }, []);

  // Auto-save schedules
  useEffect(() => {
    setSaveStatus('SAVING');
    const timer = setTimeout(() => {
      localStorage.setItem('smart_scheduler_data', JSON.stringify(schedules));
      setSaveStatus('SAVED');
    }, 3000);
    return () => clearTimeout(timer);
  }, [schedules]);

  // Save settings
  useEffect(() => {
    localStorage.setItem('smart_scheduler_settings', JSON.stringify(settings));
  }, [settings]);

  // Save announcements
  useEffect(() => {
    localStorage.setItem('smart_scheduler_announcements', JSON.stringify(announcements));
  }, [announcements]);

  const periods = useMemo(() => generatePeriods(settings), [settings]);
  
  const days = useMemo(() => {
    const allDays = settings.weekStartDay === 'SATURDAY' 
      ? ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']
      : DAYS_AR;
    return allDays.slice(0, settings.workDaysCount);
  }, [settings]);

  // Determine Today's Schedule Data dynamically based on real time
  const todayScheduleInfo = useMemo(() => {
    const jsDay = currentDate.getDay(); // 0 = Sunday
    let dayIndex = jsDay; 
    
    if (settings.weekStartDay === 'SATURDAY') {
      dayIndex = (jsDay + 1) % 7;
    }

    const fullWeekNames = settings.weekStartDay === 'SATURDAY' 
      ? ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']
      : DAYS_AR;

    const isWorkDay = dayIndex < settings.workDaysCount;

    return {
      index: dayIndex,
      name: fullWeekNames[dayIndex] || '',
      isWorkDay
    };
  }, [currentDate, settings.weekStartDay, settings.workDaysCount]);

  // --- Actions ---

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    setAuthView('LOGIN');
  };

  const handleUpdateSchedule = (teacherId: string, items: ScheduleItem[], note: string) => {
    const newSchedule: TeacherSchedule = {
      teacherId,
      items,
      lastUpdated: new Date().toISOString(),
      version: Date.now()
    };

    setSchedules(prev => {
      const others = prev.filter(s => s.teacherId !== teacherId);
      return [...others, newSchedule];
    });

    const newHistory: ScheduleHistory = {
      id: Date.now().toString(),
      teacherId,
      timestamp: new Date().toISOString(),
      scheduleSnapshot: items,
      adminNote: note,
      madeBy: currentUser?.name
    };
    setHistory(prev => [newHistory, ...prev]);
  };

  const handleAddSubstitute = (targetTeacherId: string, item: ScheduleItem) => {
    const targetSchedule = schedules.find(s => s.teacherId === targetTeacherId);
    const existingItems = targetSchedule?.items || [];
    
    handleUpdateSchedule(targetTeacherId, [...existingItems, item], `تعيين حصة احتياطي (بدل ${item.originalTeacherName})`);
    
    const notif: Notification = {
      id: Date.now().toString(),
      teacherId: targetTeacherId,
      message: `تم إسناد حصة احتياطي جديدة لك: ${item.subject} - ${item.className}`,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'ALERT'
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const handleSendMessage = (msg: ChatMessage) => {
    setMessages(prev => [...prev, msg]);
  };

  const getMyScheduleItems = () => {
    if (!currentUser) return [];
    const mySched = schedules.find(s => s.teacherId === currentUser.id);
    return mySched?.items || [];
  };

  // --- Permission Helpers ---
  const hasPermission = (permission: Permission): boolean => {
    if (!currentUser) return false;
    return currentUser.role === UserRole.ADMIN || (currentUser.permissions || []).includes(permission);
  };

  // --- Render Helpers ---

  if (!currentUser) {
    if (authView === 'REGISTER') {
      return (
        <RegisterPage 
          onRegisterSuccess={(user) => { setCurrentUser(user); setCurrentView('DASHBOARD'); }}
          onNavigateToLogin={() => setAuthView('LOGIN')}
        />
      );
    }
    return (
      <LoginPage 
        onLoginSuccess={(user) => { setCurrentUser(user); setCurrentView('DASHBOARD'); }}
        onNavigateToRegister={() => setAuthView('REGISTER')}
      />
    );
  }

  const NavItem = ({ id, label, icon: Icon }: any) => (
    <button
      onClick={() => { setCurrentView(id); setIsSidebarOpen(false); }}
      className={`relative w-full flex items-center gap-3 px-4 py-3.5 transition-all duration-200 rounded-xl mb-1 group overflow-hidden ${
        currentView === id 
        ? 'bg-gradient-to-l from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-transparent text-primary-700 dark:text-primary-300 font-bold shadow-sm' 
        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
      }`}
    >
      <div className={`transition-transform duration-200 ${currentView === id ? 'scale-110' : 'group-hover:scale-110'}`}>
         <Icon size={20} className={currentView === id ? 'text-primary-600 dark:text-primary-400' : ''} />
      </div>
      <span className="relative z-10">{label}</span>
      {currentView === id && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary-500 rounded-r-full"></div>
      )}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 flex text-right font-sans transition-colors duration-300" dir="rtl">
      
      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-30 md:hidden print:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:sticky top-0 right-0 h-screen w-72 bg-white/90 dark:bg-gray-900/95 backdrop-blur-xl border-l border-gray-200/50 dark:border-gray-800 z-40 transition-transform duration-300 print:hidden shadow-xl
        ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
      `}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl shadow-lg shadow-primary-500/30 flex items-center justify-center text-white font-bold text-xl">S</div>
            <div>
               <h1 className="font-bold text-lg text-gray-900 dark:text-white leading-none">المجدول الذكي</h1>
               <span className="text-[10px] text-primary-600 dark:text-primary-400 font-bold tracking-wider">PRO EDUCATION</span>
            </div>
          </div>
          <button className="md:hidden text-gray-500 hover:text-red-500 transition-colors" onClick={() => setIsSidebarOpen(false)}>
            <X size={24} />
          </button>
        </div>

        <div className="px-4 pb-4">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
               <div className="relative">
                 <img src={currentUser.avatar} alt="" className="w-12 h-12 rounded-xl object-cover shadow-sm" />
                 <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full"></div>
               </div>
               <div className="overflow-hidden">
                 <p className="font-bold text-sm text-gray-900 dark:text-white truncate">{currentUser.name}</p>
                 <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                   {currentUser.role === UserRole.ADMIN ? 'مدير النظام' : 'معلم'}
                   {hasPermission('MANAGE_SUBSTITUTIONS') && currentUser.role !== 'ADMIN' && ' (مشرف)'}
                 </p>
               </div>
            </div>
        </div>

        <nav className="px-4 overflow-y-auto h-[calc(100vh-180px)] custom-scrollbar space-y-0.5">
          <div className="text-xs font-bold text-gray-400 px-4 py-2 uppercase tracking-wider">القائمة الرئيسية</div>
          <NavItem id="DASHBOARD" label="لوحة التحكم" icon={LayoutDashboard} />
          
          {(hasPermission('VIEW_ALL_SCHEDULES') || currentUser.role === UserRole.ADMIN) && (
            <NavItem id="MASTER" label="الجدول العام" icon={Table} />
          )}
          
          <div className="my-2 border-t border-gray-100 dark:border-gray-800/50"></div>
          <div className="text-xs font-bold text-gray-400 px-4 py-2 uppercase tracking-wider">الإدارة والمهام</div>
          
          {hasPermission('EDIT_SCHEDULE') && (
            <NavItem id="EDITOR" label="محرر الجدول" icon={CalendarRange} />
          )}

          {hasPermission('VIEW_ASSIGNMENTS') && (
            <NavItem id="ASSIGNMENTS" label="الإسناد والنصاب" icon={Repeat} />
          )}
          
          {hasPermission('MANAGE_SUBSTITUTIONS') && (
            <NavItem id="SUBSTITUTIONS" label="حصص الاحتياطي" icon={Users} />
          )}
          
          {hasPermission('MANAGE_USERS') && (
             <NavItem id="USER_MANAGEMENT" label="المستخدمين" icon={UserCog} />
          )}
          
          <div className="my-2 border-t border-gray-100 dark:border-gray-800/50"></div>
          <div className="text-xs font-bold text-gray-400 px-4 py-2 uppercase tracking-wider">الأدوات</div>

          <NavItem id="COMMUNICATION" label="التواصل والتعاميم" icon={MessageSquare} />
          <NavItem id="REPORTS" label="التقارير" icon={FileBarChart} />
          
          {hasPermission('MANAGE_SETTINGS') && (
             <NavItem id="SETTINGS" label="الإعدادات" icon={Settings} />
          )}
        </nav>
        
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-white/80 dark:bg-gray-900/90 backdrop-blur-md border-t border-gray-100 dark:border-gray-800">
            <button 
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all font-bold text-sm"
            >
              <LogOut size={18} />
              <span>تسجيل الخروج</span>
            </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden print:h-auto print:overflow-visible transition-colors">
        {/* Top Header */}
        <header className="h-20 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200/50 dark:border-gray-800 flex items-center justify-between px-6 shrink-0 print:hidden sticky top-0 z-30 transition-colors">
          <div className="flex items-center gap-4">
             <button 
              className="md:hidden p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>
            <div>
               <h2 className="text-xl font-bold text-gray-800 dark:text-white hidden md:block tracking-tight">
                 {currentView === 'DASHBOARD' && 'لوحة التحكم الرئيسية'}
                 {currentView === 'EDITOR' && 'إدارة وتعديل الجدول'}
                 {currentView === 'MASTER' && 'الجدول المدرسي العام'}
                 {currentView === 'ASSIGNMENTS' && 'توزيع الحصص (الإسناد)'}
                 {currentView === 'SUBSTITUTIONS' && 'إدارة الاحتياطي'}
                 {currentView === 'COMMUNICATION' && 'مركز التواصل'}
                 {currentView === 'REPORTS' && 'التقارير والإحصائيات'}
                 {currentView === 'SETTINGS' && 'إعدادات النظام'}
                 {currentView === 'PROFILE' && 'الملف الشخصي'}
                 {currentView === 'USER_MANAGEMENT' && 'إدارة المستخدمين'}
               </h2>
               <p className="text-xs text-gray-400 hidden md:block mt-0.5">
                  {new Date().toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
               </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {saveStatus === 'SAVING' && (
               <span className="text-xs text-primary-500 font-bold animate-pulse bg-primary-50 dark:bg-primary-900/30 px-3 py-1 rounded-full">جاري الحفظ...</span>
            )}

            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-primary-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-primary-400 rounded-xl transition-all relative"
              >
                <Bell size={22} />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-2 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-gray-900 ring-1 ring-red-400 animate-pulse"></span>
                )}
              </button>
              
              <NotificationPanel 
                isOpen={showNotifications}
                onClose={() => setShowNotifications(false)}
                notifications={notifications}
                onMarkAsRead={(id) => setNotifications(prev => prev.map(n => n.id === id ? {...n, read: true} : n))}
              />
            </div>

            <div className="h-8 w-px bg-gray-200 dark:bg-gray-800 mx-2"></div>

            <button 
              onClick={() => setCurrentView('PROFILE')}
              className="flex items-center gap-3 p-1 pr-3 rounded-full border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all group"
            >
              <span className="text-sm font-bold text-gray-700 dark:text-gray-300 group-hover:text-primary-600 transition-colors hidden sm:block">{currentUser.name.split(' ')[0]}</span>
              <img src={currentUser.avatar} alt="Profile" className="w-8 h-8 rounded-full object-cover ring-2 ring-white dark:ring-gray-800 shadow-sm" />
            </button>
          </div>
        </header>

        {/* View Container */}
        <div className="flex-1 overflow-auto p-4 md:p-8 scroll-smooth print:overflow-visible print:p-0">
          
          {/* Dashboard */}
          {currentView === 'DASHBOARD' && (
            <div className="max-w-7xl mx-auto space-y-8">
              
              <DashboardWidgets periods={periods} settings={settings} />
              
              <NewsTicker announcements={announcements} settings={settings} />
              
              <TodayOverview 
                items={todayScheduleInfo.isWorkDay ? getMyScheduleItems().filter(i => i.dayIndex === todayScheduleInfo.index) : []}
                periods={periods}
                dayName={todayScheduleInfo.name} 
                isOffDay={!todayScheduleInfo.isWorkDay}
                teacherName={currentUser.name}
              />

              {/* Stats for Admin/Supervisors */}
              {(hasPermission('MANAGE_SETTINGS') || hasPermission('MANAGE_SUBSTITUTIONS')) && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6 print:hidden">
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow">
                    <div className="text-gray-500 dark:text-gray-400 text-sm font-bold mb-2">المعلمين</div>
                    <div className="text-3xl font-bold text-gray-900 dark:text-white">{teachers.length}</div>
                    <div className="mt-2 h-1 w-full bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                       <div className="h-full bg-blue-500 w-3/4"></div>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow">
                    <div className="text-gray-500 dark:text-gray-400 text-sm font-bold mb-2">الفصول</div>
                    <div className="text-3xl font-bold text-gray-900 dark:text-white">{classes.length}</div>
                    <div className="mt-2 h-1 w-full bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                       <div className="h-full bg-emerald-500 w-1/2"></div>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow">
                    <div className="text-gray-500 dark:text-gray-400 text-sm font-bold mb-2">إجمالي الحصص المسندة</div>
                    <div className="text-3xl font-bold text-gray-900 dark:text-white">{assignments.reduce((sum, a) => sum + a.targetWeeklyCount, 0)}</div>
                    <div className="mt-2 h-1 w-full bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                       <div className="h-full bg-purple-500 w-2/3"></div>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow relative overflow-hidden">
                    <div className="relative z-10">
                       <div className="text-gray-500 dark:text-gray-400 text-sm font-bold mb-2">تنبيهات النصاب</div>
                       <div className="text-3xl font-bold text-amber-500">
                         {teachers.filter(t => assignments.filter(a => a.teacherId === t.id).reduce((s,x) => s+x.targetWeeklyCount, 0) > t.officialQuota).length}
                       </div>
                       <div className="text-xs text-amber-600/70 dark:text-amber-400/70 mt-1 font-bold">معلمين تجاوزوا النصاب</div>
                    </div>
                    <div className="absolute right-0 top-0 w-24 h-24 bg-amber-500/10 rounded-full -mr-6 -mt-6 blur-2xl"></div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Other Views */}
          {currentView === 'EDITOR' && hasPermission('EDIT_SCHEDULE') && (
            <ScheduleEditor 
              teachers={teachers}
              schedules={schedules}
              assignments={assignments}
              classes={classes}
              subjects={subjects}
              settings={settings}
              periods={periods}
              days={days}
              currentUserRole={currentUser.role}
              onUpdateSchedule={handleUpdateSchedule}
              history={history}
              onRestoreHistory={(h) => handleUpdateSchedule(h.teacherId, h.scheduleSnapshot, `استعادة نسخة`)}
              onExit={() => setCurrentView('DASHBOARD')}
            />
          )}

          {currentView === 'MASTER' && (hasPermission('VIEW_ALL_SCHEDULES') || currentUser.role === UserRole.ADMIN) && (
             <MasterDailyView schedules={schedules} classes={classes} periods={periods} days={days} teachers={teachers} />
          )}

          {currentView === 'ASSIGNMENTS' && hasPermission('VIEW_ASSIGNMENTS') && (
             <AssignmentsPanel 
               teachers={teachers} classes={classes} subjects={subjects} assignments={assignments}
               onUpdateAssignments={setAssignments} isReadOnly={!hasPermission('MANAGE_ASSIGNMENTS')}
             />
          )}

          {currentView === 'SUBSTITUTIONS' && hasPermission('MANAGE_SUBSTITUTIONS') && (
             <SubstitutionsPanel teachers={teachers} schedules={schedules} days={days} periods={periods} onAddSubstitute={handleAddSubstitute} />
          )}

          {currentView === 'USER_MANAGEMENT' && hasPermission('MANAGE_USERS') && (
            <UserManagement teachers={teachers} onUpdateTeachers={setTeachers} />
          )}

          {currentView === 'COMMUNICATION' && (
             <CommunicationHub 
                currentUser={currentUser} users={[...teachers, ...authService.getAllTeachers().filter(t => t.id !== currentUser.id)]}
                messages={messages} notifications={notifications}
                onSendMessage={handleSendMessage}
                onMarkNotificationRead={(id) => setNotifications(prev => prev.map(n => n.id === id ? {...n, read: true} : n))}
                onDeleteNotification={(id) => setNotifications(prev => prev.filter(n => n.id !== id))}
             />
          )}

          {currentView === 'REPORTS' && (
             <ReportsPanel teachers={teachers} assignments={assignments} schedules={schedules} />
          )}

          {currentView === 'SETTINGS' && hasPermission('MANAGE_SETTINGS') && (
             <SettingsPanel 
                settings={settings} teachers={teachers} classes={classes} subjects={subjects}
                assignments={assignments} announcements={announcements}
                onUpdateSettings={setSettings} onUpdateTeachers={setTeachers} 
                onUpdateClasses={setClasses} onUpdateSubjects={setSubjects}
                onUpdateAssignments={setAssignments} onUpdateAnnouncements={setAnnouncements}
             />
          )}

          {currentView === 'PROFILE' && (
             <UserProfile 
               teacher={teachers.find(t => t.id === currentUser.id) as Teacher || currentUser as Teacher}
               onUpdate={(updatedT) => {
                  setTeachers(prev => prev.map(t => t.id === updatedT.id ? updatedT : t));
                  authService.updateUser(updatedT);
                  if (updatedT.id === currentUser.id) setCurrentUser(prev => ({...prev!, ...updatedT}));
               }}
             />
          )}

        </div>
      </main>
    </div>
  );
};

export default App;