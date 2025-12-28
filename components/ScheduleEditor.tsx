import React, { useState, useMemo, useEffect } from 'react';
import { 
  Teacher, TeacherSchedule, ScheduleItem, Period, AppSettings, 
  SchoolClass, Subject, Assignment 
} from '../types';
import { ScheduleGrid } from './ScheduleGrid';
import { generateScheduleLocal, generateScheduleAI } from '../services/geminiService';
import { EditModal } from './EditModal';
import { 
  Wand2, Hand, Play, Loader2, Save, 
  CheckCircle2, Lock, Edit3, AlertCircle, 
  LogOut, Menu, ChevronRight, Cpu, Layout, AlertTriangle, Printer
} from 'lucide-react';

interface ScheduleEditorProps {
  teachers: Teacher[];
  schedules: TeacherSchedule[];
  assignments: Assignment[];
  classes: SchoolClass[];
  subjects: Subject[];
  settings: AppSettings;
  periods: Period[];
  days: string[];
  currentUserRole: string;
  onUpdateSchedule: (teacherId: string, items: ScheduleItem[], note: string) => void;
  history: any[];
  onRestoreHistory: (item: any) => void;
  onExit: () => void;
}

export const ScheduleEditor: React.FC<ScheduleEditorProps> = ({
  teachers, schedules, assignments, classes, subjects, settings, periods, days,
  onUpdateSchedule, onExit
}) => {
  // --- Modes ---
  const [activeTab, setActiveTab] = useState<'MANUAL' | 'LOCAL' | 'AI'>('MANUAL');
  
  // --- Selection & UI State ---
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [selectedForGen, setSelectedForGen] = useState<string[]>([]);
  const [filterGenSubject, setFilterGenSubject] = useState<string>('ALL');

  // --- Process State ---
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('جاهز للعمل');
  const [statusType, setStatusType] = useState<'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  // --- Manual Edit State ---
  const [isEditMode, setIsEditMode] = useState(false);
  const [editModal, setEditModal] = useState<{isOpen: boolean, day: number, period: string, item?: ScheduleItem}>({ isOpen: false, day: 0, period: '', item: undefined });

  // --- Derived Data ---
  const currentTeacher = teachers.find(t => t.id === selectedTeacherId);
  const currentSchedule = schedules.find(s => s.teacherId === selectedTeacherId);
  const currentItems = currentSchedule?.items || [];
  
  // --- Effects ---
  
  // Auto-select unlocked teachers when switching to generation modes
  useEffect(() => {
    if ((activeTab === 'LOCAL' || activeTab === 'AI') && selectedForGen.length === 0 && teachers.length > 0) {
       const unlocked = teachers.filter(t => !t.isLocked).map(t => t.id);
       setSelectedForGen(unlocked);
    }
  }, [activeTab, teachers]);

  // --- Logging Helper ---
  const addLog = (msg: string) => setLogs(prev => [msg, ...prev].slice(0, 5));

  // --- Generation Logic ---

  const runGeneration = async (mode: 'LOCAL' | 'AI') => {
    // 1. Validate Selection
    const targets = teachers.filter(t => selectedForGen.includes(t.id));
    if (targets.length === 0) {
      setStatusMessage('⚠️ يرجى اختيار معلم واحد على الأقل من القائمة.');
      setStatusType('ERROR');
      return;
    }

    // 2. Initial UI State
    setIsProcessing(true);
    setStatusType('LOADING');
    setProgress(0);
    setLogs([]);
    addLog(`بدء التوليد بنظام: ${mode === 'LOCAL' ? 'الخوارزمية المحلية' : 'الذكاء الاصطناعي'}`);
    
    let successCount = 0;
    let failCount = 0;
    
    // 3. Loop
    for (let i = 0; i < targets.length; i++) {
      const teacher = targets[i];
      const percent = Math.round(((i) / targets.length) * 100);
      
      // Update UI
      setStatusMessage(`جاري معالجة: ${teacher.name} (${i + 1}/${targets.length})`);
      setProgress(percent);
      
      // Force Delay for Visual Feedback
      await new Promise(resolve => setTimeout(resolve, 100));

      if (teacher.isLocked) {
        addLog(`تم تخطي ${teacher.name} (مجمد)`);
        continue;
      }

      // Check Assignments
      const teacherAssignments = assignments.filter(a => a.teacherId === teacher.id);
      if (teacherAssignments.length === 0) {
        addLog(`❌ تنبيه: ${teacher.name} ليس لديه حصص مسندة.`);
        failCount++;
        // If single teacher selected, stop and warn user
        if (targets.length === 1) {
           setStatusMessage(`توقف: المعلم ${teacher.name} ليس لديه حصص في صفحة الإسناد.`);
           setStatusType('ERROR');
           setIsProcessing(false);
           return; 
        }
        continue;
      }

      const assignmentList = teacherAssignments.map(a => {
        const cls = classes.find(c => c.id === a.classId);
        return { className: cls?.name || '?', count: a.targetWeeklyCount };
      });

      try {
        let items: ScheduleItem[] = [];
        
        if (mode === 'LOCAL') {
           items = generateScheduleLocal(
             teacher.name, teacher.subject, assignmentList, 
             settings.periodsPerDay, settings.workDaysCount, teacher.unavailableDays || [],
             schedules // Pass all schedules to check for class conflicts
           );
        } else {
           // AI Mode
           try {
             items = await generateScheduleAI(
               teacher.name, teacher.subject, assignmentList,
               settings.periodsPerDay, settings.workDaysCount, teacher.unavailableDays || []
             );
           } catch (e) {
             console.error("AI Error", e);
             addLog(`فشل AI مع ${teacher.name}، التحويل للمحلي.`);
             items = generateScheduleLocal(
               teacher.name, teacher.subject, assignmentList,
               settings.periodsPerDay, settings.workDaysCount, teacher.unavailableDays || [],
               schedules
             );
           }
        }

        if (items.length > 0) {
          onUpdateSchedule(teacher.id, items, `توليد ${mode === 'LOCAL' ? 'محلي' : 'ذكي'}`);
          addLog(`✅ تم توليد جدول ${teacher.name}`);
          successCount++;
        } else {
           addLog(`⚠️ لم يتم توليد حصص لـ ${teacher.name}`);
        }

      } catch (err) {
        console.error(err);
        addLog(`خطأ غير متوقع مع ${teacher.name}`);
      }
    }

    // 4. Finish
    setProgress(100);
    if (successCount > 0) {
      setStatusMessage(`✅ اكتملت العملية! تم بنجاح لـ ${successCount} معلم.`);
      setStatusType('SUCCESS');
      
      // Auto-switch to view result
      if (targets.length > 0) {
         setSelectedTeacherId(targets[0].id);
         setTimeout(() => setActiveTab('MANUAL'), 1500);
      }
    } else {
      setStatusMessage(`⚠️ اكتملت العملية ولكن لم يتم توليد جداول (تحقق من الإسناد).`);
      setStatusType('ERROR');
    }
    setIsProcessing(false);
  };

  // --- Helpers ---
  const handleToggleSelectForGen = (id: string) => {
    setSelectedForGen(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSelectAllForGen = () => {
    const filteredTeachers = teachers.filter(t => 
      !t.isLocked && (filterGenSubject === 'ALL' || t.subject === filterGenSubject)
    );
    const allIds = filteredTeachers.map(t => t.id);
    const allSelected = allIds.every(id => selectedForGen.includes(id));
    setSelectedForGen(prev => allSelected ? prev.filter(id => !allIds.includes(id)) : Array.from(new Set([...prev, ...allIds])));
  };

  const pendingAssignments = useMemo(() => {
    if (!currentTeacher) return []; 
    const tAssigns = assignments.filter(a => a.teacherId === currentTeacher.id);
    return tAssigns.map(assign => {
       const cls = classes.find(c => c.id === assign.classId);
       const sub = subjects.find(s => s.id === assign.subjectId);
       const placedCount = currentItems.filter(item => item.className === cls?.name && item.subject === sub?.name).length;
       return {
         ...assign, className: cls?.name, subjectName: sub?.name,
         placed: placedCount, remaining: Math.max(0, assign.targetWeeklyCount - placedCount),
         isComplete: placedCount >= assign.targetWeeklyCount
       };
    }).sort((a, b) => b.remaining - a.remaining);
  }, [currentTeacher, currentItems, assignments, classes, subjects]);

  const handleSaveSlot = (data: any) => {
     let newItems = [...currentItems].filter(i => !(i.dayIndex === editModal.day && i.periodId === editModal.period));
     newItems.push({
       dayIndex: editModal.day, periodId: editModal.period,
       subject: data.subject, className: data.className, room: data.room, periodSpan: data.periodSpan
     });
     onUpdateSchedule(selectedTeacherId, newItems, "تعديل يدوي");
     setEditModal({ ...editModal, isOpen: false });
  };

  const handleMoveItem = (source: ScheduleItem, tDay: number, tPeriod: string) => {
      const newItems = currentItems.filter(i => !(i.dayIndex === source.dayIndex && i.periodId === source.periodId));
      if (newItems.some(i => i.dayIndex === tDay && i.periodId === tPeriod)) {
         alert('عذراً، الخانة مشغولة.'); return;
      }
      newItems.push({ ...source, dayIndex: tDay, periodId: tPeriod });
      onUpdateSchedule(selectedTeacherId, newItems, "نقل يدوي");
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900 overflow-hidden relative print:bg-white print:h-auto print:overflow-visible">
      
      {/* --- BIG STATUS BAR (Hidden in print) --- */}
      <div className={`
        flex flex-col justify-center px-6 py-3 shadow-md z-30 transition-all duration-300 min-h-[80px] print:hidden
        ${statusType === 'LOADING' ? 'bg-blue-600 text-white' : ''}
        ${statusType === 'SUCCESS' ? 'bg-green-600 text-white' : ''}
        ${statusType === 'ERROR' ? 'bg-red-600 text-white' : ''}
        ${statusType === 'IDLE' ? 'bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700' : ''}
      `}>
         <div className="flex items-center justify-between w-full">
             <div className="flex items-center gap-4">
                <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className={`p-2 rounded-lg ${statusType !== 'IDLE' ? 'text-white hover:bg-white/20' : 'text-gray-500 hover:bg-gray-100'}`}>
                   {isSidebarOpen ? <ChevronRight size={28} /> : <Menu size={28} />}
                </button>
                
                <div className="flex items-center gap-4">
                   {statusType === 'LOADING' && <Loader2 size={32} className="animate-spin" />}
                   {statusType === 'SUCCESS' && <CheckCircle2 size={32} />}
                   {statusType === 'ERROR' && <AlertTriangle size={32} />}
                   {statusType === 'IDLE' && <Layout size={32} className="text-primary-600" />}

                   <div>
                      <h1 className={`text-2xl font-bold ${statusType !== 'IDLE' ? 'text-white' : 'text-gray-900 dark:text-white'}`}>
                        {statusMessage}
                      </h1>
                      {statusType === 'LOADING' && (
                        <div className="text-blue-100 text-sm animate-pulse">يرجى الانتظار، جاري توزيع الحصص...</div>
                      )}
                      {statusType === 'IDLE' && (
                        <div className="text-gray-500 dark:text-gray-400 text-sm">
                           {activeTab === 'MANUAL' ? 'وضع التعديل اليدوي' : 'جاهز لبدء التوليد الآلي'}
                        </div>
                      )}
                   </div>
                </div>
             </div>

             <button onClick={onExit} className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg ${statusType !== 'IDLE' ? 'text-white hover:bg-white/20' : 'text-red-600 hover:bg-red-50'}`}>
                <span className="hidden md:inline">خروج من المحرر</span> <LogOut size={20} />
             </button>
         </div>

         {/* Progress Bar (Visible only when loading) */}
         {statusType === 'LOADING' && (
           <div className="w-full h-2 bg-black/20 rounded-full mt-4 overflow-hidden relative">
              <div 
                className="h-full bg-white/90 shadow-lg transition-all duration-300 ease-out" 
                style={{ width: `${progress}%` }}
              ></div>
           </div>
         )}
      </div>

      <div className="flex flex-1 overflow-hidden print:overflow-visible">
        {/* --- SIDEBAR CONTROLS --- */}
        <div className={`
          bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col shadow-xl z-20 transition-all duration-300 print:hidden
          ${isSidebarOpen ? 'w-80' : 'w-0 overflow-hidden'}
        `}>
           {/* TABS */}
           <div className="p-3 grid grid-cols-3 gap-2 border-b border-gray-100 dark:border-gray-700">
              <button onClick={() => setActiveTab('MANUAL')} className={`py-3 text-xs font-bold rounded-lg flex flex-col items-center gap-1 transition-all ${activeTab === 'MANUAL' ? 'bg-primary-50 text-primary-700 ring-2 ring-primary-500' : 'text-gray-500 hover:bg-gray-50'}`}>
                 <Hand size={20} /> يدوي
              </button>
              <button onClick={() => setActiveTab('LOCAL')} className={`py-3 text-xs font-bold rounded-lg flex flex-col items-center gap-1 transition-all ${activeTab === 'LOCAL' ? 'bg-amber-50 text-amber-700 ring-2 ring-amber-500' : 'text-gray-500 hover:bg-gray-50'}`}>
                 <Cpu size={20} /> خوارزمية
              </button>
              <button onClick={() => setActiveTab('AI')} className={`py-3 text-xs font-bold rounded-lg flex flex-col items-center gap-1 transition-all ${activeTab === 'AI' ? 'bg-purple-50 text-purple-700 ring-2 ring-purple-500' : 'text-gray-500 hover:bg-gray-50'}`}>
                 <Wand2 size={20} /> ذكي AI
              </button>
           </div>

           <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-6">
              
              {/* === MANUAL === */}
              {activeTab === 'MANUAL' && (
                <div className="space-y-6 animate-fadeIn">
                   <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 dark:text-gray-400">اختر المعلم للتعديل</label>
                      <select 
                        value={selectedTeacherId} 
                        onChange={(e) => setSelectedTeacherId(e.target.value)} 
                        className="w-full p-3 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500"
                      >
                         {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                   </div>
                   
                   <button 
                     onClick={() => setIsEditMode(!isEditMode)} 
                     className={`w-full py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all ${isEditMode ? 'bg-green-600 text-white shadow-lg' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                   >
                      {isEditMode ? <Save size={18} /> : <Edit3 size={18} />} 
                      {isEditMode ? 'إنهاء وحفظ التعديل' : 'تفعيل وضع التعديل'}
                   </button>

                   <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                      <h4 className="font-bold text-gray-800 dark:text-white text-sm mb-3 flex items-center gap-2">
                        <Layout size={16} className="text-primary-600" /> 
                        قائمة المهام (الإسناد)
                      </h4>
                      
                      <div className="space-y-2">
                         {pendingAssignments.length === 0 ? (
                           <div className="text-center p-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-gray-400 text-xs">
                             لا يوجد حصص مسندة لهذا المعلم، أو تم اكتمال الجدول.
                           </div>
                         ) : pendingAssignments.map(item => (
                           <div key={item.id} className={`p-3 rounded-lg border text-sm flex justify-between items-center transition-all ${item.isComplete ? 'bg-green-50 border-green-100 opacity-60' : 'bg-white border-gray-200 shadow-sm'}`}>
                              <div>
                                <span className="font-bold text-gray-800 dark:text-gray-200 block">{item.className}</span>
                                <span className="text-xs text-gray-500">{item.subjectName}</span>
                              </div>
                              <div className="text-center">
                                <span className={`font-bold text-lg ${item.isComplete ? 'text-green-600' : 'text-amber-600'}`}>
                                  {item.remaining}
                                </span>
                                <span className="text-[10px] text-gray-400 block">متبقي</span>
                              </div>
                           </div>
                         ))}
                      </div>
                   </div>
                </div>
              )}

              {/* === GENERATION (LOCAL OR AI) === */}
              {(activeTab === 'LOCAL' || activeTab === 'AI') && (
                 <div className="space-y-6 animate-fadeIn">
                    <div className={`p-4 rounded-xl border-l-4 ${activeTab === 'LOCAL' ? 'bg-amber-50 border-amber-500 text-amber-900' : 'bg-purple-50 border-purple-500 text-purple-900'}`}>
                       <h3 className="font-bold text-sm mb-2 flex items-center gap-2">
                          {activeTab === 'LOCAL' ? <Cpu size={18} /> : <Wand2 size={18} />}
                          {activeTab === 'LOCAL' ? 'المولد المحلي (بدون إنترنت)' : 'المولد الذكي (Gemini AI)'}
                       </h3>
                       <p className="text-xs opacity-80 leading-relaxed">
                          {activeTab === 'LOCAL' 
                           ? 'الخيار الأسرع والأكثر استقراراً. يقوم بتوزيع الحصص رياضياً لضمان عدم وجود فراغات.' 
                           : 'يقوم بتحليل القيود بذكاء اصطناعي لتوزيع الحصص. يتطلب إنترنت.'}
                       </p>
                    </div>

                    <div>
                       <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-bold text-gray-700 dark:text-gray-300">حدد المعلمين ({selectedForGen.length})</span>
                          <button onClick={handleSelectAllForGen} className="text-xs text-primary-600 font-bold hover:underline">تحديد الكل</button>
                       </div>
                       <div className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg h-64 overflow-y-auto p-1 custom-scrollbar">
                          {teachers.length === 0 && <div className="p-4 text-center text-xs text-gray-400">لا يوجد معلمين</div>}
                          {teachers.map(t => (
                            <div 
                              key={t.id} 
                              onClick={() => !t.isLocked && handleToggleSelectForGen(t.id)} 
                              className={`flex items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-600 cursor-pointer border-b border-gray-100 dark:border-gray-600/50 last:border-0 ${t.isLocked ? 'opacity-50 cursor-not-allowed bg-gray-50' : ''}`}
                            >
                               <div className={`w-5 h-5 rounded flex items-center justify-center mr-3 transition-colors ${selectedForGen.includes(t.id) ? 'bg-primary-600 text-white' : 'border border-gray-300 bg-white'}`}>
                                  {selectedForGen.includes(t.id) && <CheckCircle2 size={14} />}
                               </div>
                               <div className="flex-1 min-w-0">
                                  <div className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{t.name}</div>
                                  <div className="text-[10px] text-gray-500 truncate">{t.subject}</div>
                               </div>
                               {t.isLocked && <Lock size={14} className="text-gray-400" />}
                            </div>
                          ))}
                       </div>
                    </div>

                    <button 
                       onClick={() => runGeneration(activeTab === 'LOCAL' ? 'LOCAL' : 'AI')}
                       disabled={isProcessing || selectedForGen.length === 0}
                       className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-3 ${isProcessing ? 'opacity-70 cursor-wait' : ''} ${activeTab === 'LOCAL' ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700' : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700'}`}
                    >
                       {isProcessing ? <Loader2 className="animate-spin" size={24} /> : <Play size={24} fill="currentColor" />}
                       <span className="text-lg">{isProcessing ? 'جاري العمل...' : 'بدء التوليد الآن'}</span>
                    </button>

                    {/* Logs Area */}
                    {logs.length > 0 && (
                      <div className="mt-4 p-3 bg-gray-900 text-green-400 font-mono text-xs rounded-lg shadow-inner h-32 overflow-y-auto custom-scrollbar">
                        {logs.map((log, idx) => (
                          <div key={idx} className="border-b border-gray-800 pb-1 mb-1 last:border-0">
                            {`> ${log}`}
                          </div>
                        ))}
                      </div>
                    )}
                 </div>
              )}
           </div>
        </div>

        {/* --- MAIN GRID AREA --- */}
        <div className="flex-1 bg-gray-100 dark:bg-gray-900 overflow-auto p-4 md:p-8 custom-scrollbar print:bg-white print:p-0 print:overflow-visible">
           {/* Print Header */}
           {currentTeacher && (
             <div className="hidden print:block text-center mb-6 pb-4 border-b">
               <h1 className="text-2xl font-bold">جدول الحصص للمعلم</h1>
               <h2 className="text-xl mt-2">{currentTeacher.name} - {currentTeacher.subject}</h2>
             </div>
           )}

           {currentTeacher ? (
             <div className="max-w-5xl mx-auto space-y-4">
               {/* Quick Info Bar */}
               <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 print:hidden">
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 font-bold text-xl">
                       {currentTeacher.name.charAt(0)}
                     </div>
                     <div>
                       <h2 className="text-xl font-bold text-gray-900 dark:text-white">{currentTeacher.name}</h2>
                       <p className="text-sm text-gray-500 dark:text-gray-400">{currentTeacher.subject} - {currentTeacher.status === 'ORIGINAL' ? 'أساسي' : 'منتدب'}</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-4">
                     <div className="text-right">
                        <div className="text-sm text-gray-500">الحصص الموزعة</div>
                        <div className="text-2xl font-bold text-primary-600">{currentItems.length}</div>
                     </div>
                     <button onClick={handlePrint} className="bg-gray-900 text-white p-3 rounded-lg hover:bg-gray-800 shadow-sm">
                       <Printer size={20} />
                     </button>
                  </div>
               </div>

               <ScheduleGrid 
                  scheduleItems={currentItems}
                  isEditable={isEditMode && !currentTeacher.isLocked}
                  onEditSlot={(day, period, item) => setEditModal({isOpen: true, day, period, item})}
                  onMoveItem={handleMoveItem}
                  settings={settings}
                  periods={periods}
                  days={days}
                  unavailableDays={currentTeacher.unavailableDays || []}
                  isLocked={currentTeacher.isLocked}
                  todayIndex={-1} 
                />
             </div>
           ) : (
             <div className="flex flex-col items-center justify-center h-full text-gray-400 animate-fadeIn print:hidden">
               <AlertCircle size={48} className="mb-4 opacity-20" />
               <p className="text-lg">اختر معلماً من القائمة الجانبية لعرض جدوله</p>
             </div>
           )}
        </div>
      </div>

      <EditModal 
        isOpen={editModal.isOpen}
        onClose={() => setEditModal({ ...editModal, isOpen: false })}
        onSave={handleSaveSlot}
        onDelete={() => {
           const newItems = currentItems.filter(i => !(i.dayIndex === editModal.day && i.periodId === editModal.period));
           onUpdateSchedule(selectedTeacherId, newItems, "حذف");
           setEditModal({...editModal, isOpen: false});
        }}
        initialData={editModal.item}
        classes={classes} subjects={subjects} title="تعديل الحصة"
      />
    </div>
  );
};