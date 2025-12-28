

import React, { useState, useMemo } from 'react';
import { Teacher, SchoolClass, Subject, AppSettings, TeacherStatus, UserRole, Assignment, Announcement, AnnouncementCategory, ThemeColor } from '../types';
import { Plus, Trash2, Clock, User, BookOpen, Briefcase, Lock, Unlock, Database, Layers, ChevronLeft, FolderPlus, Users, Megaphone, CheckCircle2, X, School, Tag, Palette } from 'lucide-react';
import { DataImporter } from './DataImporter';

interface SettingsPanelProps {
  settings: AppSettings;
  teachers: Teacher[];
  classes: SchoolClass[];
  subjects: Subject[];
  assignments?: Assignment[]; 
  announcements?: Announcement[];
  onUpdateSettings: (s: AppSettings) => void;
  onUpdateTeachers: (t: Teacher[]) => void;
  onUpdateClasses: (c: SchoolClass[]) => void;
  onUpdateSubjects: (s: Subject[]) => void;
  onUpdateAssignments?: (a: Assignment[]) => void;
  onUpdateAnnouncements?: (a: Announcement[]) => void;
}

const DAYS_OF_WEEK_SUN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_OF_WEEK_SAT = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

const THEME_OPTIONS: { id: ThemeColor, label: string, color: string }[] = [
  { id: 'OCEAN', label: 'أزرق محيطي (الافتراضي)', color: 'bg-[#0ea5e9]' },
  { id: 'NATURE', label: 'طبيعة خضراء', color: 'bg-[#10b981]' },
  { id: 'ROYAL', label: 'بنفسجي ملكي', color: 'bg-[#8b5cf6]' },
  { id: 'SUNSET', label: 'غروب برتقالي', color: 'bg-[#f97316]' },
  { id: 'ROSE', label: 'وردي', color: 'bg-[#f43f5e]' },
  { id: 'SLATE', label: 'رسمي رمادي', color: 'bg-[#64748b]' },
];

const COLOR_OPTIONS: { value: AnnouncementCategory['color'], label: string, bg: string }[] = [
  { value: 'blue', label: 'أزرق', bg: 'bg-blue-500' },
  { value: 'red', label: 'أحمر', bg: 'bg-red-500' },
  { value: 'green', label: 'أخضر', bg: 'bg-green-500' },
  { value: 'amber', label: 'برتقالي', bg: 'bg-amber-500' },
  { value: 'purple', label: 'بنفسجي', bg: 'bg-purple-500' },
  { value: 'teal', label: 'سماوي', bg: 'bg-teal-500' },
  { value: 'indigo', label: 'نيلي', bg: 'bg-indigo-500' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings, teachers, classes, subjects, assignments, announcements = [],
  onUpdateSettings, onUpdateTeachers, onUpdateClasses, onUpdateSubjects, onUpdateAssignments, onUpdateAnnouncements
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'teachers' | 'classes' | 'subjects' | 'announcements' | 'import'>('general');

  // Local state for inputs
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [newGradeName, setNewGradeName] = useState('');
  
  const [newClass, setNewClass] = useState('');
  const [newClassQuota, setNewClassQuota] = useState(35);
  
  // Subject State
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [newSubject, setNewSubject] = useState('');
  const [newSubjectQuota, setNewSubjectQuota] = useState(2);
  
  // Teacher Form
  const [tName, setTName] = useState('');
  const [tSubject, setTSubject] = useState('');
  const [tStatus, setTStatus] = useState<TeacherStatus>('ORIGINAL');
  const [tQuota, setTQuota] = useState(18);

  // Announcement Form
  const [annContent, setAnnContent] = useState('');
  const [annType, setAnnType] = useState<string>('INFO');
  const [annDuration, setAnnDuration] = useState(10);
  const [annOrder, setAnnOrder] = useState(1);

  // Announcement Categories State
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatColor, setNewCatColor] = useState<AnnouncementCategory['color']>('blue');

  // Derived Unique Grades
  const uniqueGrades = useMemo(() => {
    const grades = Array.from(new Set(classes.map(c => c.gradeLevel))).filter(Boolean).sort();
    return grades;
  }, [classes]);

  // Temporary state for a newly added grade that has no classes yet
  const [tempGrades, setTempGrades] = useState<string[]>([]);

  const allGrades = Array.from(new Set([...uniqueGrades, ...tempGrades]));

  const addTeacher = () => {
    if (!tName) return;
    const newTeacher: Teacher = {
      id: `t${Date.now()}`,
      name: tName,
      email: `teacher${Date.now()}@school.com`,
      role: UserRole.TEACHER,
      subject: tSubject || 'عام',
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(tName)}&background=random`,
      supervisionType: 'SPECIAL',
      status: tStatus,
      officialQuota: tQuota,
      unavailableDays: [],
      isLocked: false
    };
    onUpdateTeachers([...teachers, newTeacher]);
    setTName('');
    setTSubject('');
    setTQuota(18);
  };

  const addAnnouncement = () => {
    if (!annContent.trim() || !onUpdateAnnouncements) return;
    const newAnn: Announcement = {
      id: Date.now().toString(),
      content: annContent,
      type: annType,
      duration: annDuration,
      order: annOrder,
      isActive: true,
      createdAt: new Date().toISOString()
    };
    onUpdateAnnouncements([...announcements, newAnn]);
    setAnnContent('');
    setAnnOrder(prev => prev + 1);
  };

  const addAnnouncementCategory = () => {
    if (!newCatLabel.trim()) return;
    const newCat: AnnouncementCategory = {
      id: `CAT_${Date.now()}`,
      label: newCatLabel,
      color: newCatColor,
      isDefault: false
    };
    const updatedCats = [...(settings.announcementCategories || []), newCat];
    onUpdateSettings({ ...settings, announcementCategories: updatedCats });
    setNewCatLabel('');
  };

  const removeAnnouncementCategory = (id: string) => {
    const updatedCats = settings.announcementCategories.filter(c => c.id !== id);
    onUpdateSettings({ ...settings, announcementCategories: updatedCats });
  };

  const toggleAnnouncementStatus = (id: string) => {
    if (!onUpdateAnnouncements) return;
    const updated = announcements.map(a => a.id === id ? { ...a, isActive: !a.isActive } : a);
    onUpdateAnnouncements(updated);
  };

  const deleteAnnouncement = (id: string) => {
    if (!onUpdateAnnouncements) return;
    const updated = announcements.filter(a => a.id !== id);
    onUpdateAnnouncements(updated);
  };

  const toggleUnavailableDay = (teacherId: string, dayIndex: number) => {
    const updated = teachers.map(t => {
      if (t.id === teacherId) {
        const days = t.unavailableDays.includes(dayIndex)
          ? t.unavailableDays.filter(d => d !== dayIndex)
          : [...t.unavailableDays, dayIndex];
        return { ...t, unavailableDays: days };
      }
      return t;
    });
    onUpdateTeachers(updated);
  };

  const toggleLock = (teacherId: string) => {
    const updated = teachers.map(t => {
       if (t.id === teacherId) return { ...t, isLocked: !t.isLocked };
       return t;
    });
    onUpdateTeachers(updated);
  };

  const handleAddGrade = () => {
    if (!newGradeName.trim()) return;
    if (!allGrades.includes(newGradeName.trim())) {
      setTempGrades([...tempGrades, newGradeName.trim()]);
    }
    setSelectedGrade(newGradeName.trim());
    setNewGradeName('');
  };

  const handleDeleteGrade = (grade: string) => {
    if (confirm(`هل أنت متأكد من حذف الصف "${grade}"؟ سيتم حذف جميع الفصول التابعة له.`)) {
      const updatedClasses = classes.filter(c => c.gradeLevel !== grade);
      onUpdateClasses(updatedClasses);
      setTempGrades(tempGrades.filter(g => g !== grade));
      if (selectedGrade === grade) setSelectedGrade(null);
    }
  };

  const addClass = () => {
    if (!newClass || !selectedGrade) return;
    const cls: SchoolClass = { 
      id: `c${Date.now()}`, 
      name: newClass, 
      gradeLevel: selectedGrade,
      maxWeeklyPeriods: newClassQuota 
    };
    onUpdateClasses([...classes, cls]);
    setNewClass('');
  };

  const addSubject = () => {
    if (!newSubject) return;
    const sub: Subject = { 
      id: `s${Date.now()}`, 
      name: newSubject,
      defaultWeeklyQuota: newSubjectQuota
    };
    onUpdateSubjects([...subjects, sub]);
    setNewSubject('');
  };

  const handleImportTeachers = (imported: Teacher[]) => {
    onUpdateTeachers([...teachers, ...imported]);
  };

  const handleImportClasses = (imported: SchoolClass[]) => {
    onUpdateClasses([...classes, ...imported]);
  };

  const handleImportSubjects = (imported: Subject[]) => {
    onUpdateSubjects([...subjects, ...imported]);
  };

  const handleImportAssignments = (imported: Assignment[]) => {
    if (onUpdateAssignments && assignments) {
       onUpdateAssignments([...assignments, ...imported]);
    }
  };

  const handleImportAnnouncements = (imported: Announcement[]) => {
    if (onUpdateAnnouncements) {
       onUpdateAnnouncements([...announcements, ...imported]);
    }
  };

  const daysList = settings.weekStartDay === 'SATURDAY' ? DAYS_OF_WEEK_SAT : DAYS_OF_WEEK_SUN;
  const workDays = daysList.slice(0, settings.workDaysCount); 

  // Helpers for Subject View
  const selectedSubject = subjects.find(s => s.id === selectedSubjectId);
  const teachersForSubject = useMemo(() => {
    if (!selectedSubject) return [];
    return teachers.filter(t => t.subject.trim() === selectedSubject.name.trim());
  }, [teachers, selectedSubject]);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="flex border-b border-gray-100 dark:border-gray-700 overflow-x-auto whitespace-nowrap scrollbar-hide">
        <button
          onClick={() => setActiveTab('general')}
          className={`flex-1 py-4 px-6 text-sm font-bold flex items-center justify-center gap-2 min-w-fit transition-colors ${activeTab === 'general' ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 border-b-2 border-primary-600' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <Clock size={18} />
          الإعدادات والمظهر
        </button>
        <button
          onClick={() => setActiveTab('teachers')}
          className={`flex-1 py-4 px-6 text-sm font-bold flex items-center justify-center gap-2 min-w-fit transition-colors ${activeTab === 'teachers' ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 border-b-2 border-primary-600' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <User size={18} />
          المعلمين
        </button>
        <button
          onClick={() => setActiveTab('classes')}
          className={`flex-1 py-4 px-6 text-sm font-bold flex items-center justify-center gap-2 min-w-fit transition-colors ${activeTab === 'classes' ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 border-b-2 border-primary-600' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <Briefcase size={18} />
          الفصول
        </button>
        <button
          onClick={() => setActiveTab('subjects')}
          className={`flex-1 py-4 px-6 text-sm font-bold flex items-center justify-center gap-2 min-w-fit transition-colors ${activeTab === 'subjects' ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 border-b-2 border-primary-600' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <BookOpen size={18} />
          المواد الدراسية
        </button>
        <button
          onClick={() => setActiveTab('announcements')}
          className={`flex-1 py-4 px-6 text-sm font-bold flex items-center justify-center gap-2 min-w-fit transition-colors ${activeTab === 'announcements' ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 border-b-2 border-primary-600' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <Megaphone size={18} />
          الإعلانات
        </button>
        <button
          onClick={() => setActiveTab('import')}
          className={`flex-1 py-4 px-6 text-sm font-bold flex items-center justify-center gap-2 min-w-fit transition-colors ${activeTab === 'import' ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 border-b-2 border-primary-600' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <Database size={18} />
          استيراد وتصدير
        </button>
      </div>

      <div className="p-4 md:p-8">
        {/* --- GENERAL SETTINGS --- */}
        {activeTab === 'general' && (
          <div className="space-y-8 animate-fadeIn">
            
            {/* Theme Section */}
            <div className="bg-gray-50/50 dark:bg-gray-700/20 p-6 rounded-2xl border border-gray-100 dark:border-gray-700">
               <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                 <Palette size={20} className="text-primary-600" />
                 مظهر التطبيق
               </h3>
               
               <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {THEME_OPTIONS.map(theme => (
                    <button
                      key={theme.id}
                      onClick={() => onUpdateSettings({ ...settings, themeColor: theme.id })}
                      className={`relative flex flex-col items-center gap-3 p-3 rounded-xl border-2 transition-all hover:bg-white dark:hover:bg-gray-700 ${settings.themeColor === theme.id ? 'border-primary-500 bg-white dark:bg-gray-700 shadow-sm ring-2 ring-primary-200 dark:ring-primary-900' : 'border-transparent'}`}
                    >
                      <div className={`w-12 h-12 rounded-full shadow-md ${theme.color}`}></div>
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300 text-center">{theme.label}</span>
                      {settings.themeColor === theme.id && (
                        <div className="absolute top-2 right-2 w-5 h-5 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center shadow-sm text-primary-600">
                          <CheckCircle2 size={14} />
                        </div>
                      )}
                    </button>
                  ))}
               </div>
            </div>

            {/* School Info */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700">
               <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">بيانات المدرسة</h3>
               
               <div className="space-y-4">
                 <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                       <School size={16} />
                       اسم المدرسة (يظهر في التقارير والشاشة الرئيسية)
                    </label>
                    <input 
                      type="text"
                      value={settings.schoolName}
                      onChange={(e) => onUpdateSettings({ ...settings, schoolName: e.target.value })}
                      className="w-full max-w-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl shadow-sm focus:border-primary-500 focus:ring-primary-500 p-3 border outline-none transition-all focus:ring-2"
                      placeholder="أدخل اسم المدرسة هنا"
                    />
                 </div>
               </div>
            </div>

            {/* Timing Config */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">إعدادات الجدول الزمني</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">بداية الأسبوع</label>
                  <select
                    value={settings.weekStartDay}
                    onChange={(e) => onUpdateSettings({ ...settings, weekStartDay: e.target.value as 'SATURDAY' | 'SUNDAY' })}
                    className="w-full border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl shadow-sm focus:border-primary-500 focus:ring-primary-500 p-3 border outline-none"
                  >
                    <option value="SUNDAY">الأحد</option>
                    <option value="SATURDAY">السبت</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">عدد أيام العمل الأسبوعية</label>
                  <select
                    value={settings.workDaysCount}
                    onChange={(e) => onUpdateSettings({ ...settings, workDaysCount: parseInt(e.target.value) })}
                    className="w-full border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl shadow-sm focus:border-primary-500 focus:ring-primary-500 p-3 border outline-none"
                  >
                    <option value="5">5 أيام</option>
                    <option value="6">6 أيام</option>
                    <option value="7">7 أيام</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">وقت بداية اليوم</label>
                  <input
                    type="time"
                    value={settings.dayStartTime}
                    onChange={(e) => onUpdateSettings({ ...settings, dayStartTime: e.target.value })}
                    className="w-full border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl shadow-sm focus:border-primary-500 focus:ring-primary-500 p-3 border outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">مدة الحصة (دقيقة)</label>
                  <input
                    type="number"
                    value={settings.periodDuration}
                    onChange={(e) => onUpdateSettings({ ...settings, periodDuration: parseInt(e.target.value) })}
                    className="w-full border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl shadow-sm focus:border-primary-500 focus:ring-primary-500 p-3 border outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">مدة الفسحة (دقيقة)</label>
                  <input
                    type="number"
                    value={settings.breakDuration}
                    onChange={(e) => onUpdateSettings({ ...settings, breakDuration: parseInt(e.target.value) })}
                    className="w-full border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl shadow-sm focus:border-primary-500 focus:ring-primary-500 p-3 border outline-none"
                  />
                </div>
                
                 <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">عدد الحصص اليومي</label>
                  <input
                    type="number"
                    value={settings.periodsPerDay}
                    onChange={(e) => onUpdateSettings({ ...settings, periodsPerDay: parseInt(e.target.value) })}
                    className="w-full border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-xl shadow-sm focus:border-primary-500 focus:ring-primary-500 p-3 border outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- TEACHERS MANAGEMENT --- */}
        {activeTab === 'teachers' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Add Teacher Form */}
            <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-2xl border border-gray-200 dark:border-gray-600">
              <h4 className="font-bold text-base text-gray-800 dark:text-white mb-4">إضافة معلم جديد</h4>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                <div className="md:col-span-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 block mb-1">الاسم</label>
                  <input value={tName} onChange={(e) => setTName(e.target.value)} className="w-full text-sm p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg outline-none focus:ring-2 focus:ring-primary-500" placeholder="الاسم" />
                </div>
                <div className="md:col-span-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 block mb-1">التخصص</label>
                  <input value={tSubject} onChange={(e) => setTSubject(e.target.value)} className="w-full text-sm p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg outline-none focus:ring-2 focus:ring-primary-500" placeholder="المادة" />
                </div>
                <div className="md:col-span-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 block mb-1">الصفة الوظيفية</label>
                  <select value={tStatus} onChange={(e) => setTStatus(e.target.value as TeacherStatus)} className="w-full text-sm p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg outline-none focus:ring-2 focus:ring-primary-500">
                    <option value="ORIGINAL">أساسي</option>
                    <option value="SECONDED">منتدب</option>
                    <option value="RETIRED">معاش</option>
                    <option value="WAGE">بالأجر</option>
                  </select>
                </div>
                <div className="md:col-span-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 block mb-1">النصاب</label>
                  <input type="number" value={tQuota} onChange={(e) => setTQuota(parseInt(e.target.value))} className="w-full text-sm p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg outline-none focus:ring-2 focus:ring-primary-500" />
                </div>
                <button onClick={addTeacher} className="bg-primary-600 text-white p-3 rounded-lg hover:bg-primary-700 h-[46px] w-full md:w-auto flex justify-center items-center shadow-md shadow-primary-200 dark:shadow-none transition-transform hover:scale-105 active:scale-95">
                  <Plus size={20} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 dark:text-gray-300 min-w-[150px]">المعلم</th>
                    <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 dark:text-gray-300">النصاب</th>
                    <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 dark:text-gray-300 min-w-[200px]">أيام التفرغ</th>
                    <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 dark:text-gray-300">تجميد</th>
                    <th className="px-4 py-4 text-right text-xs font-bold text-gray-500 dark:text-gray-300">حذف</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {teachers.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <img src={t.avatar} className="w-8 h-8 rounded-full" alt="" />
                          <div>
                            <div className="text-sm font-bold text-gray-900 dark:text-white">{t.name}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {t.subject} • <span className="text-primary-600 dark:text-primary-400">{t.status === 'ORIGINAL' ? 'أساسي' : t.status}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-800 dark:text-gray-200 font-bold">{t.officialQuota}</td>
                      <td className="px-4 py-4">
                        <div className="flex gap-1 flex-wrap">
                          {workDays.map((dayName, idx) => (
                            <button
                              key={idx}
                              onClick={() => toggleUnavailableDay(t.id, idx)}
                              title={t.unavailableDays.includes(idx) ? "غير متاح" : "متاح"}
                              className={`w-6 h-6 rounded text-[10px] flex items-center justify-center transition-all ${
                                t.unavailableDays.includes(idx) 
                                ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 font-bold border border-red-200 dark:border-red-800 shadow-sm scale-90' 
                                : 'bg-gray-50 dark:bg-gray-700 text-gray-400 dark:text-gray-500 border border-gray-100 dark:border-gray-600 hover:bg-gray-200 dark:hover:bg-gray-600'
                              }`}
                            >
                              {dayName[0]}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <button 
                           onClick={() => toggleLock(t.id)}
                           className={`p-1.5 rounded-lg transition-colors ${t.isLocked ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' : 'text-gray-300 hover:text-gray-500 dark:hover:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                           title="تجميد الجدول (عدم التعديل عند التوليد التلقائي)"
                        >
                          {t.isLocked ? <Lock size={18} /> : <Unlock size={18} />}
                        </button>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                         <button 
                           onClick={() => onUpdateTeachers(teachers.filter(x => x.id !== t.id))}
                           className="text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 p-2 rounded-lg transition-colors"
                         >
                           <Trash2 size={18} />
                         </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- CLASSES --- */}
        {activeTab === 'classes' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn">
             
             {/* Grades List */}
             <div className="lg:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 h-full flex flex-col shadow-sm">
                <h4 className="font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <Layers size={20} className="text-primary-600" />
                  الصفوف الدراسية
                </h4>
                
                <div className="flex gap-2 mb-6">
                  <input 
                    value={newGradeName}
                    onChange={(e) => setNewGradeName(e.target.value)}
                    placeholder="صف جديد..."
                    className="flex-1 text-sm p-2.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <button onClick={handleAddGrade} className="bg-primary-600 text-white p-2.5 rounded-lg hover:bg-primary-700 shadow-sm">
                    <FolderPlus size={20} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 max-h-[500px] custom-scrollbar pr-1">
                   {allGrades.length === 0 && <div className="text-center text-gray-400 text-sm py-4">لا توجد صفوف مضافة</div>}
                   {allGrades.map(grade => (
                     <div 
                       key={grade}
                       onClick={() => setSelectedGrade(grade)}
                       className={`p-3 rounded-xl flex justify-between items-center cursor-pointer transition-all ${selectedGrade === grade ? 'bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 shadow-sm' : 'border border-transparent hover:bg-gray-50 dark:hover:bg-gray-700/50'}`}
                     >
                        <span className={`text-sm ${selectedGrade === grade ? 'font-bold text-primary-700 dark:text-primary-300' : 'text-gray-700 dark:text-gray-300'}`}>
                          {grade}
                        </span>
                        <div className="flex items-center gap-2">
                           <span className="text-xs bg-white dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-full border border-gray-100 dark:border-gray-600">
                             {classes.filter(c => c.gradeLevel === grade).length}
                           </span>
                           <button 
                             onClick={(e) => { e.stopPropagation(); handleDeleteGrade(grade); }}
                             className="text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20"
                           >
                             <Trash2 size={14} />
                           </button>
                        </div>
                     </div>
                   ))}
                </div>
             </div>

             {/* Classes List */}
             <div className="lg:col-span-2">
               <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm min-h-[400px]">
                 <div className="flex justify-between items-center mb-6">
                    <h4 className="font-bold text-gray-900 dark:text-white flex items-center gap-2 text-lg">
                      <Briefcase size={20} className="text-primary-600" />
                      {selectedGrade ? `فصول: ${selectedGrade}` : 'إدارة الفصول'}
                    </h4>
                 </div>

                 {!selectedGrade ? (
                    <div className="flex flex-col items-center justify-center h-[300px] text-gray-400 bg-gray-50 dark:bg-gray-700/30 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-600">
                       <ChevronLeft size={48} className="mb-4 opacity-20" />
                       <p>اختر صفاً من القائمة الجانبية</p>
                    </div>
                 ) : (
                    <>
                      <div className="flex flex-wrap gap-3 mb-6 p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-gray-100 dark:border-gray-600">
                        <div className="flex-1 min-w-[150px]">
                          <label className="text-xs font-bold text-gray-500 block mb-1">اسم الفصل</label>
                          <input 
                            value={newClass}
                            onChange={(e) => setNewClass(e.target.value)}
                            placeholder="مثال: 1/1"
                            className="w-full text-sm p-2.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg"
                          />
                        </div>
                        <div className="w-32">
                          <label className="text-xs font-bold text-gray-500 block mb-1">النصاب</label>
                          <input 
                            type="number"
                            value={newClassQuota}
                            onChange={(e) => setNewClassQuota(parseInt(e.target.value))}
                            className="w-full text-sm p-2.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg"
                          />
                        </div>
                        <div className="flex items-end">
                          <button onClick={addClass} className="bg-green-600 text-white p-2.5 rounded-lg hover:bg-green-700 h-[42px] w-full flex items-center justify-center gap-2 px-6 shadow-md shadow-green-200 dark:shadow-none font-bold text-sm">
                            <Plus size={18} /> إضافة
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                         {classes.filter(c => c.gradeLevel === selectedGrade).length === 0 && (
                           <div className="col-span-full text-center py-8 text-gray-400">لا توجد فصول بعد.</div>
                         )}
                         {classes.filter(c => c.gradeLevel === selectedGrade).map(c => (
                           <div key={c.id} className="flex justify-between items-center p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow">
                             <div>
                               <div className="font-bold text-gray-900 dark:text-white text-lg">{c.name}</div>
                               <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">النصاب: {c.maxWeeklyPeriods} حصة</div>
                             </div>
                             <button 
                               onClick={() => onUpdateClasses(classes.filter(x => x.id !== c.id))}
                               className="text-gray-400 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                             >
                               <Trash2 size={18} />
                             </button>
                           </div>
                         ))}
                      </div>
                    </>
                 )}
               </div>
             </div>
          </div>
        )}

        {/* --- SUBJECTS --- */}
        {activeTab === 'subjects' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn">
             
             {/* Subjects List */}
             <div className="lg:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 h-full flex flex-col shadow-sm">
                <h4 className="font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <BookOpen size={20} className="text-primary-600" />
                  قائمة المواد
                </h4>
                
                <div className="flex gap-2 mb-6">
                  <input 
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="مادة جديدة..."
                    className="flex-1 text-sm p-2.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <input 
                    type="number"
                    value={newSubjectQuota}
                    onChange={(e) => setNewSubjectQuota(parseInt(e.target.value))}
                    className="w-16 text-sm p-2.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-center outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="#"
                    title="النصاب الافتراضي"
                  />
                  <button onClick={addSubject} className="bg-primary-600 text-white p-2.5 rounded-lg hover:bg-primary-700 shadow-sm">
                    <Plus size={20} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 max-h-[500px] custom-scrollbar pr-1">
                   {subjects.length === 0 && <div className="text-center text-gray-400 text-sm py-4">لا توجد مواد مضافة</div>}
                   {subjects.map(s => (
                     <div 
                       key={s.id}
                       onClick={() => setSelectedSubjectId(s.id)}
                       className={`p-3 rounded-xl flex justify-between items-center cursor-pointer transition-all ${selectedSubjectId === s.id ? 'bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 shadow-sm' : 'border border-transparent hover:bg-gray-50 dark:hover:bg-gray-700/50'}`}
                     >
                        <div className="flex flex-col">
                           <span className={`text-sm ${selectedSubjectId === s.id ? 'font-bold text-primary-700 dark:text-primary-300' : 'text-gray-700 dark:text-gray-300'}`}>
                             {s.name}
                           </span>
                           <span className="text-[10px] text-gray-400">{s.defaultWeeklyQuota} حصة/أسبوع</span>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); onUpdateSubjects(subjects.filter(x => x.id !== s.id)); }}
                          className="text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 size={14} />
                        </button>
                     </div>
                   ))}
                </div>
             </div>

             {/* Subject Detail */}
             <div className="lg:col-span-2">
               <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm min-h-[400px]">
                   <h4 className="font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2 text-lg">
                     <Users size={20} className="text-primary-600" />
                     معلمو المادة {selectedSubject ? `(${selectedSubject.name})` : ''}
                   </h4>

                   {!selectedSubject ? (
                      <div className="flex flex-col items-center justify-center h-[300px] text-gray-400 bg-gray-50 dark:bg-gray-700/30 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-600">
                         <ChevronLeft size={48} className="mb-4 opacity-20" />
                         <p>اختر مادة لعرض تفاصيلها</p>
                      </div>
                   ) : (
                      <div className="animate-fadeIn">
                        <div className="flex justify-between items-start mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
                           <div>
                             <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{selectedSubject.name}</h2>
                             <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">النصاب الافتراضي للمادة: {selectedSubject.defaultWeeklyQuota} حصص</p>
                           </div>
                           <div className="bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 px-4 py-2 rounded-xl text-sm font-bold shadow-sm">
                             {teachersForSubject.length} معلم
                           </div>
                        </div>

                        {teachersForSubject.length === 0 ? (
                          <div className="text-center py-12 text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/20 rounded-xl border border-gray-100 dark:border-gray-700">
                            لا يوجد معلمون مسجلون تحت تخصص "{selectedSubject.name}" حالياً.
                            <br />
                            <span className="text-xs text-gray-400 block mt-2">يمكنك إضافة معلمين وتعيين تخصصهم من تبويب "المعلمين".</span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             {teachersForSubject.map(t => (
                               <div key={t.id} className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:shadow-md transition-all">
                                  <img src={t.avatar} className="w-12 h-12 rounded-full border border-gray-100 dark:border-gray-600" alt="" />
                                  <div>
                                    <div className="font-bold text-sm text-gray-800 dark:text-gray-200">{t.name}</div>
                                    <div className="text-xs text-gray-500 dark:text-gray-400">
                                       {t.status === 'ORIGINAL' ? 'أساسي' : t.status === 'SECONDED' ? 'منتدب' : 'متعاقد'} • نصاب: {t.officialQuota}
                                    </div>
                                  </div>
                               </div>
                             ))}
                          </div>
                        )}
                      </div>
                   )}
               </div>
             </div>
          </div>
        )}

        {/* --- ANNOUNCEMENTS --- */}
        {activeTab === 'announcements' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="flex items-center gap-4 text-gray-800 dark:text-white mb-6">
               <div className="w-12 h-12 rounded-2xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400 shadow-sm">
                 <Megaphone size={28} />
               </div>
               <div>
                  <h3 className="font-bold text-xl">الشريط الإخباري والإعلانات</h3>
                  <p className="text-sm text-gray-500">إدارة الرسائل التي تظهر في لوحة التحكم</p>
               </div>
            </div>

            {/* Manage Categories Section */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-600 shadow-sm">
               <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                 <Tag size={16} className="text-primary-500" /> إدارة التصنيفات
               </h4>
               
               <div className="flex flex-wrap gap-2 mb-6">
                  {settings.announcementCategories.map(cat => (
                    <div key={cat.id} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold bg-${cat.color}-100 text-${cat.color}-700 dark:bg-${cat.color}-900/30 dark:text-${cat.color}-300 border border-${cat.color}-200 dark:border-${cat.color}-800 transition-transform hover:scale-105`}>
                       {cat.label}
                       {!cat.isDefault && (
                         <button 
                           onClick={() => removeAnnouncementCategory(cat.id)}
                           className="p-0.5 hover:bg-black/10 rounded-full transition-colors ml-1"
                         >
                           <X size={12} />
                         </button>
                       )}
                    </div>
                  ))}
               </div>

               <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl max-w-xl border border-gray-200 dark:border-gray-600">
                  <input 
                    value={newCatLabel}
                    onChange={(e) => setNewCatLabel(e.target.value)}
                    placeholder="اسم تصنيف جديد..."
                    className="flex-1 text-sm bg-transparent border-none focus:ring-0 p-1 text-gray-800 dark:text-white outline-none"
                  />
                  <div className="flex gap-1.5 px-2 border-l border-r border-gray-200 dark:border-gray-600 mx-2">
                    {COLOR_OPTIONS.map(c => (
                      <button 
                        key={c.value}
                        onClick={() => setNewCatColor(c.value)}
                        className={`w-5 h-5 rounded-full ${c.bg} ${newCatColor === c.value ? 'ring-2 ring-offset-2 ring-gray-400 dark:ring-offset-gray-800 scale-110' : 'opacity-60 hover:opacity-100'}`}
                        title={c.label}
                      />
                    ))}
                  </div>
                  <button 
                    onClick={addAnnouncementCategory}
                    className="bg-primary-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-primary-700 transition-colors"
                  >
                    إضافة
                  </button>
               </div>
            </div>

            {/* Add Announcement */}
            <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-2xl border border-gray-200 dark:border-gray-600">
               <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4">نشر إعلان جديد</h4>
               <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
                  <div className="flex-1 w-full">
                     <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 block">نص الإعلان / المعلومة</label>
                     <input 
                       value={annContent}
                       onChange={(e) => setAnnContent(e.target.value)}
                       className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-primary-500"
                       placeholder="اكتب المحتوى هنا..."
                     />
                  </div>
                  <div className="w-full md:w-40">
                     <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 block">النوع</label>
                     <select 
                       value={annType}
                       onChange={(e) => setAnnType(e.target.value)}
                       className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-primary-500"
                     >
                        {settings.announcementCategories.map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.label}</option>
                        ))}
                     </select>
                  </div>
                  <div className="w-full md:w-28">
                     <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 block">المدة (ث)</label>
                     <input 
                       type="number"
                       min="3"
                       value={annDuration}
                       onChange={(e) => setAnnDuration(parseInt(e.target.value))}
                       className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white text-center outline-none focus:ring-2 focus:ring-primary-500"
                     />
                  </div>
                  <div className="w-full md:w-24">
                     <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 block">الترتيب</label>
                     <input 
                       type="number"
                       min="1"
                       value={annOrder}
                       onChange={(e) => setAnnOrder(parseInt(e.target.value))}
                       className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white text-center outline-none focus:ring-2 focus:ring-primary-500"
                     />
                  </div>
                  <button 
                    onClick={addAnnouncement}
                    className="w-full md:w-auto bg-primary-600 text-white p-3 rounded-xl hover:bg-primary-700 flex items-center justify-center shadow-md shadow-primary-200 dark:shadow-none"
                  >
                    <Plus size={24} />
                  </button>
               </div>
            </div>

            {/* List */}
            <div className="grid grid-cols-1 gap-4">
               {announcements.sort((a,b) => a.order - b.order).map(ann => {
                  const category = settings.announcementCategories.find(c => c.id === ann.type) || settings.announcementCategories[0];
                  return (
                    <div key={ann.id} className="flex items-center gap-4 bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm transition-all hover:shadow-md">
                      <div className="flex flex-col items-center justify-center w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold text-sm">
                        {ann.order}
                      </div>
                      <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-[10px] px-2 py-0.5 rounded font-bold bg-${category.color}-100 text-${category.color}-700 dark:bg-${category.color}-900/30 dark:text-${category.color}-300`}>
                                {category.label}
                            </span>
                            <span className="text-xs text-gray-400">{ann.duration} ثانية</span>
                          </div>
                          <p className={`text-sm ${!ann.isActive ? 'text-gray-400 line-through' : 'text-gray-800 dark:text-gray-200'}`}>
                            {ann.content}
                          </p>
                      </div>
                      <div className="flex gap-2">
                          <button 
                            onClick={() => toggleAnnouncementStatus(ann.id)}
                            className={`p-2 rounded-lg transition-colors ${ann.isActive ? 'text-green-600 bg-green-50 hover:bg-green-100 dark:bg-green-900/20' : 'text-gray-400 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700'}`}
                            title={ann.isActive ? "تعطيل" : "تفعيل"}
                          >
                            {ann.isActive ? <CheckCircle2 size={18} /> : <X size={18} />}
                          </button>
                          <button 
                            onClick={() => deleteAnnouncement(ann.id)}
                            className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="حذف"
                          >
                            <Trash2 size={18} />
                          </button>
                      </div>
                    </div>
                  );
               })}
               {announcements.length === 0 && (
                  <div className="text-center p-12 text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl flex flex-col items-center justify-center">
                     <Megaphone size={32} className="opacity-20 mb-2" />
                     <p>لا توجد إعلانات مسجلة حالياً</p>
                  </div>
               )}
            </div>
          </div>
        )}

        {/* --- IMPORT --- */}
        {activeTab === 'import' && (
          <DataImporter 
            teachers={teachers} classes={classes} subjects={subjects}
            onImportTeachers={handleImportTeachers} onImportClasses={handleImportClasses}
            onImportSubjects={handleImportSubjects} onImportAssignments={handleImportAssignments}
            onImportAnnouncements={handleImportAnnouncements}
          />
        )}
      </div>
    </div>
  );
};