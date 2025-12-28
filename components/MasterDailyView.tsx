
import React, { useState, useMemo, useRef } from 'react';
import { TeacherSchedule, SchoolClass, Period, Teacher, ScheduleItem } from '../types';
import { Calendar, Users, LayoutGrid, Filter, X, Printer, CheckSquare, Square, ChevronDown, FileText } from 'lucide-react';
import { useReactToPrint } from 'react-to-print'; // We will simulate this logic manually to keep dependencies low

interface MasterDailyViewProps {
  schedules: TeacherSchedule[];
  classes: SchoolClass[];
  periods: Period[];
  days: string[];
  teachers: Teacher[];
}

type PrintMode = 'MASTER_TEACHERS' | 'MASTER_CLASSES' | 'INDIVIDUAL_TEACHERS' | 'INDIVIDUAL_CLASSES';

export const MasterDailyView: React.FC<MasterDailyViewProps> = ({ 
  schedules, classes, periods, days, teachers
}) => {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'CLASSES' | 'TEACHERS'>('TEACHERS');
  
  // Filter States
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterSubject, setFilterSubject] = useState<string>('ALL');

  // Print States
  const [showPrintMenu, setShowPrintMenu] = useState(false);
  const [printMode, setPrintMode] = useState<PrintMode>('MASTER_TEACHERS');
  const [selectedPrintIds, setSelectedPrintIds] = useState<string[]>([]);
  
  const hasActiveFilters = filterStatus !== 'ALL' || filterSubject !== 'ALL';

  const clearFilters = () => {
    setFilterStatus('ALL');
    setFilterSubject('ALL');
  };

  // Derived Lists
  const uniqueSubjects = useMemo(() => {
    const subs = new Set(teachers.map(t => t.subject));
    return Array.from(subs).filter(Boolean).sort();
  }, [teachers]);

  // Filter Logic
  const filteredTeachers = useMemo(() => {
    return teachers.filter(t => {
      const statusMatch = filterStatus === 'ALL' || t.status === filterStatus;
      const subjectMatch = filterSubject === 'ALL' || t.subject === filterSubject;
      return statusMatch && subjectMatch;
    });
  }, [teachers, filterStatus, filterSubject]);

  // --- Data Access Helpers ---

  // Find who teaches a specific class at a specific period
  const getCellDataForClass = (classId: string, periodId: string, dayIdx: number) => {
    const className = classes.find(c => c.id === classId)?.name;
    for (const schedule of schedules) {
      const item = schedule.items.find(
        i => i.dayIndex === dayIdx && i.periodId === periodId && i.className === className
      );
      if (item) {
        return { ...item, teacherId: schedule.teacherId };
      }
    }
    return null;
  };

  // Find what a teacher is teaching
  const getCellDataForTeacher = (teacherId: string, periodId: string, dayIdx: number) => {
    const schedule = schedules.find(s => s.teacherId === teacherId);
    if (!schedule) return null;
    return schedule.items.find(i => i.dayIndex === dayIdx && i.periodId === periodId);
  };

  // --- Print Logic Helpers ---

  const handlePrintSetup = (mode: PrintMode) => {
    setPrintMode(mode);
    if (mode === 'INDIVIDUAL_TEACHERS') {
      setSelectedPrintIds(teachers.map(t => t.id)); // Default select all
    } else if (mode === 'INDIVIDUAL_CLASSES') {
      setSelectedPrintIds(classes.map(c => c.id)); // Default select all
    } else {
      setSelectedPrintIds([]);
    }
  };

  const togglePrintId = (id: string) => {
    setSelectedPrintIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleAllPrintIds = () => {
    if (printMode === 'INDIVIDUAL_TEACHERS') {
      if (selectedPrintIds.length === teachers.length) setSelectedPrintIds([]);
      else setSelectedPrintIds(teachers.map(t => t.id));
    } else if (printMode === 'INDIVIDUAL_CLASSES') {
      if (selectedPrintIds.length === classes.length) setSelectedPrintIds([]);
      else setSelectedPrintIds(classes.map(c => c.id));
    }
  };

  const handleExecutePrint = () => {
    setShowPrintMenu(false);
    // Allow React a moment to close the modal before printing so the modal doesn't block view
    setTimeout(() => {
      window.print();
    }, 300);
  };

  // --- Render Functions for Print View ---

  const renderIndividualTeacherTable = (teacher: Teacher) => {
    return (
      <div key={teacher.id} className="break-inside-avoid page-break-inside-avoid border-2 border-gray-800 rounded-lg p-4 mb-8">
        <div className="flex justify-between items-center mb-4 border-b border-gray-400 pb-2">
           <div>
             <h3 className="text-xl font-bold">{teacher.name}</h3>
             <p className="text-sm text-gray-600">{teacher.subject} - النصاب: {teacher.officialQuota}</p>
           </div>
           <div className="text-left">
             <div className="font-bold">جدول المعلم</div>
           </div>
        </div>
        <table className="w-full text-xs border-collapse border border-gray-400">
           <thead>
             <tr className="bg-gray-100">
               <th className="border border-gray-400 p-1 w-16">اليوم</th>
               {periods.map(p => <th key={p.id} className="border border-gray-400 p-1">{p.name}</th>)}
             </tr>
           </thead>
           <tbody>
             {days.map((day, dIdx) => (
               <tr key={dIdx}>
                 <td className="border border-gray-400 p-1 font-bold bg-gray-50">{day}</td>
                 {periods.map(p => {
                    const item = getCellDataForTeacher(teacher.id, p.id, dIdx);
                    return (
                      <td key={p.id} className="border border-gray-400 p-1 text-center h-10">
                         {item ? (
                           <div>
                             <div className="font-bold">{item.className}</div>
                             <div className="text-[9px]">{item.subject}</div>
                             {item.room && <div className="text-[8px] italic">{item.room}</div>}
                           </div>
                         ) : '-'}
                      </td>
                    );
                 })}
               </tr>
             ))}
           </tbody>
        </table>
      </div>
    );
  };

  const renderIndividualClassTable = (cls: SchoolClass) => {
    return (
      <div key={cls.id} className="break-inside-avoid page-break-inside-avoid border-2 border-gray-800 rounded-lg p-4 mb-8">
        <div className="flex justify-between items-center mb-4 border-b border-gray-400 pb-2">
           <div>
             <h3 className="text-xl font-bold">جدول فصل: {cls.name}</h3>
             <p className="text-sm text-gray-600">الصف: {cls.gradeLevel}</p>
           </div>
        </div>
        <table className="w-full text-xs border-collapse border border-gray-400">
           <thead>
             <tr className="bg-gray-100">
               <th className="border border-gray-400 p-1 w-16">اليوم</th>
               {periods.map(p => <th key={p.id} className="border border-gray-400 p-1">{p.name}</th>)}
             </tr>
           </thead>
           <tbody>
             {days.map((day, dIdx) => (
               <tr key={dIdx}>
                 <td className="border border-gray-400 p-1 font-bold bg-gray-50">{day}</td>
                 {periods.map(p => {
                    const item = getCellDataForClass(cls.id, p.id, dIdx);
                    const teacher = teachers.find(t => t.id === item?.teacherId);
                    return (
                      <td key={p.id} className="border border-gray-400 p-1 text-center h-10">
                         {item ? (
                           <div>
                             <div className="font-bold">{item.subject}</div>
                             <div className="text-[9px]">{teacher?.name.split(' ').slice(0, 2).join(' ')}</div>
                           </div>
                         ) : '-'}
                      </td>
                    );
                 })}
               </tr>
             ))}
           </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 flex flex-col h-full print:p-0 print:border-none print:shadow-none">
      
      {/* --- HIDDEN PRINT AREA --- */}
      <div className="hidden print:block w-full">
         <div className="text-center mb-4 pb-2 border-b border-black">
            <h1 className="text-2xl font-bold mb-1">نظام الجدول المدرسي</h1>
            <p className="text-sm">
               {printMode === 'MASTER_TEACHERS' && `الجدول العام للمعلمين - يوم ${days[selectedDayIndex]}`}
               {printMode === 'MASTER_CLASSES' && `الجدول العام للفصول - يوم ${days[selectedDayIndex]}`}
               {printMode === 'INDIVIDUAL_TEACHERS' && `جداول المعلمين (منفصلة)`}
               {printMode === 'INDIVIDUAL_CLASSES' && `جداول الفصول (منفصلة)`}
            </p>
         </div>
         
         {/* Logic to Render Print Content Based on Mode */}
         <div className="w-full">
            {(printMode === 'MASTER_TEACHERS' || printMode === 'MASTER_CLASSES') && (
               <table className="min-w-full border-collapse border border-gray-800 text-[10px]">
                 <thead>
                   <tr className="bg-gray-200">
                     <th className="border border-gray-800 p-1">{printMode === 'MASTER_TEACHERS' ? 'المعلم' : 'الفصل'}</th>
                     {periods.map(p => <th key={p.id} className="border border-gray-800 p-1">{p.name}</th>)}
                   </tr>
                 </thead>
                 <tbody>
                    {printMode === 'MASTER_TEACHERS' 
                      ? teachers.map(t => (
                        <tr key={t.id} className="break-inside-avoid">
                           <td className="border border-gray-800 p-1 font-bold bg-gray-50">{t.name}</td>
                           {periods.map(p => {
                             const item = getCellDataForTeacher(t.id, p.id, selectedDayIndex);
                             return (
                               <td key={p.id} className="border border-gray-800 p-1 text-center">
                                 {item ? `${item.className} (${item.subject})` : ''}
                               </td>
                             );
                           })}
                        </tr>
                      ))
                      : classes.map(c => (
                        <tr key={c.id} className="break-inside-avoid">
                           <td className="border border-gray-800 p-1 font-bold bg-gray-50">{c.name}</td>
                           {periods.map(p => {
                             const item = getCellDataForClass(c.id, p.id, selectedDayIndex);
                             return (
                               <td key={p.id} className="border border-gray-800 p-1 text-center">
                                 {item ? item.subject : ''}
                               </td>
                             );
                           })}
                        </tr>
                      ))
                    }
                 </tbody>
               </table>
            )}

            {printMode === 'INDIVIDUAL_TEACHERS' && (
              <div className="grid grid-cols-1 gap-6">
                {teachers.filter(t => selectedPrintIds.includes(t.id)).map(renderIndividualTeacherTable)}
              </div>
            )}

            {printMode === 'INDIVIDUAL_CLASSES' && (
              <div className="grid grid-cols-1 gap-6">
                {classes.filter(c => selectedPrintIds.includes(c.id)).map(renderIndividualClassTable)}
              </div>
            )}
         </div>
         
         <div className="mt-8 pt-4 border-t border-gray-400 text-xs text-center text-gray-500">
            تم الاستخراج بتاريخ {new Date().toLocaleDateString('ar-EG')}
         </div>
      </div>

      {/* --- SCREEN HEADER (Hidden in Print) --- */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-6 gap-4 print:hidden">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary-600" />
            الجدول العام (اليومي)
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
             استعراض شامل للحصص الموزعة لهذا اليوم
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          
          {/* Enhanced Print Button (Triggers Modal) */}
          <button 
             onClick={() => { setShowPrintMenu(true); handlePrintSetup('MASTER_TEACHERS'); }}
             className="flex items-center gap-2 bg-gray-900 text-white px-3 py-2 rounded-lg text-sm hover:bg-gray-800 transition-colors shadow-sm"
          >
            <Printer size={16} />
            خيارات الطباعة
            <ChevronDown size={14} />
          </button>
             
          {/* Print Modal (Centered) */}
          {showPrintMenu && (
            <>
              {/* Backdrop */}
              <div 
                className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity"
                onClick={() => setShowPrintMenu(false)}
              ></div>
              
              {/* Modal Container */}
              <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 z-50 p-6 animate-in fade-in zoom-in-95 duration-200">
                 
                 {/* Modal Header */}
                 <div className="flex justify-between items-center mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
                   <div className="flex items-center gap-3">
                      <div className="bg-primary-100 dark:bg-primary-900/30 p-2 rounded-lg text-primary-600 dark:text-primary-400">
                        <Printer size={24} />
                      </div>
                      <div>
                        <span className="font-bold text-lg text-gray-900 dark:text-white block">إعدادات الطباعة</span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">تخصيص تقرير الجدول وتصديره</span>
                      </div>
                   </div>
                   <button 
                     onClick={() => setShowPrintMenu(false)} 
                     className="text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 p-2 rounded-lg transition-colors"
                   >
                     <X size={20} />
                   </button>
                 </div>
                 
                 <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase mb-2 tracking-wider">نوع التقرير</p>
                      <div className="grid grid-cols-2 gap-2">
                          <button onClick={() => handlePrintSetup('MASTER_TEACHERS')} className={`p-3 rounded-lg text-sm flex flex-col items-center gap-2 transition-all border ${printMode === 'MASTER_TEACHERS' ? 'bg-primary-50 border-primary-500 text-primary-700 ring-1 ring-primary-500' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-white'}`}>
                             <LayoutGrid size={20} /> <span className="font-bold">جدول عام (معلمين)</span>
                          </button>
                          <button onClick={() => handlePrintSetup('MASTER_CLASSES')} className={`p-3 rounded-lg text-sm flex flex-col items-center gap-2 transition-all border ${printMode === 'MASTER_CLASSES' ? 'bg-primary-50 border-primary-500 text-primary-700 ring-1 ring-primary-500' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-white'}`}>
                             <Users size={20} /> <span className="font-bold">جدول عام (فصول)</span>
                          </button>
                          <button onClick={() => handlePrintSetup('INDIVIDUAL_TEACHERS')} className={`p-3 rounded-lg text-sm flex flex-col items-center gap-2 transition-all border ${printMode === 'INDIVIDUAL_TEACHERS' ? 'bg-primary-50 border-primary-500 text-primary-700 ring-1 ring-primary-500' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-white'}`}>
                             <FileText size={20} /> <span className="font-bold">جداول فردية (معلمين)</span>
                          </button>
                          <button onClick={() => handlePrintSetup('INDIVIDUAL_CLASSES')} className={`p-3 rounded-lg text-sm flex flex-col items-center gap-2 transition-all border ${printMode === 'INDIVIDUAL_CLASSES' ? 'bg-primary-50 border-primary-500 text-primary-700 ring-1 ring-primary-500' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-white'}`}>
                             <FileText size={20} /> <span className="font-bold">جداول فردية (فصول)</span>
                          </button>
                      </div>
                    </div>

                    {/* Selection List for Individual Modes */}
                    {(printMode === 'INDIVIDUAL_TEACHERS' || printMode === 'INDIVIDUAL_CLASSES') && (
                      <div className="bg-gray-50 dark:bg-gray-700/30 border border-gray-100 dark:border-gray-600 rounded-xl p-3 animate-fadeIn">
                         <div className="flex justify-between items-center mb-2 px-1">
                            <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                               تحديد {printMode === 'INDIVIDUAL_TEACHERS' ? 'المعلمين' : 'الفصول'} ({selectedPrintIds.length})
                            </span>
                            <button onClick={toggleAllPrintIds} className="text-xs text-primary-600 font-bold hover:underline">
                               تحديد/إلغاء الكل
                            </button>
                         </div>
                         <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-1 bg-white dark:bg-gray-800 p-2 rounded-lg border border-gray-200 dark:border-gray-600">
                            {(printMode === 'INDIVIDUAL_TEACHERS' ? teachers : classes).map((item: any) => (
                               <label key={item.id} className="flex items-center gap-3 text-sm p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg cursor-pointer transition-colors">
                                 <div className={`w-4 h-4 border-2 rounded flex items-center justify-center transition-colors ${selectedPrintIds.includes(item.id) ? 'bg-primary-600 border-primary-600' : 'border-gray-300 bg-white'}`}>
                                    {selectedPrintIds.includes(item.id) && <CheckSquare size={12} className="text-white" />}
                                 </div>
                                 <span className="text-gray-800 dark:text-gray-200 font-medium">{item.name}</span>
                               </label>
                            ))}
                         </div>
                      </div>
                    )}
                 </div>

                 <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                   <button 
                     onClick={handleExecutePrint}
                     className="w-full bg-primary-600 text-white py-3.5 rounded-xl text-base font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-200 dark:shadow-none flex items-center justify-center gap-2 transform active:scale-95"
                   >
                     <Printer size={20} />
                     تنفيذ الطباعة / تصدير PDF
                   </button>
                 </div>
              </div>
            </>
          )}

          <div className="h-8 w-px bg-gray-200 dark:bg-gray-700 mx-1 hidden sm:block"></div>

          {/* Filters */}
          <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 p-1.5 rounded-lg border border-gray-100 dark:border-gray-600 transition-all">
             <div className={`text-gray-400 px-1 ${hasActiveFilters ? 'text-primary-500' : ''}`}><Filter size={16} /></div>
             
             <select 
               value={filterStatus}
               onChange={(e) => setFilterStatus(e.target.value)}
               className="bg-white dark:bg-gray-600 border border-gray-200 dark:border-gray-500 text-gray-700 dark:text-gray-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
             >
               <option value="ALL">كل الحالات</option>
               <option value="ORIGINAL">أساسي</option>
               <option value="SECONDED">منتدب</option>
               <option value="WAGE">بالأجر</option>
               <option value="RETIRED">معاش</option>
             </select>

             <select 
               value={filterSubject}
               onChange={(e) => setFilterSubject(e.target.value)}
               className="bg-white dark:bg-gray-600 border border-gray-200 dark:border-gray-500 text-gray-700 dark:text-gray-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 max-w-[120px]"
             >
               <option value="ALL">كل المواد</option>
               {uniqueSubjects.map(sub => (
                 <option key={sub} value={sub}>{sub}</option>
               ))}
             </select>

             {hasActiveFilters && (
                <button 
                  onClick={clearFilters}
                  className="p-1.5 bg-gray-200 dark:bg-gray-600 hover:bg-red-100 dark:hover:bg-red-900/30 hover:text-red-500 rounded-md transition-colors animate-in fade-in zoom-in duration-200"
                  title="مسح التصفية"
                >
                  <X size={14} />
                </button>
             )}
          </div>

          <div className="h-8 w-px bg-gray-200 dark:bg-gray-700 mx-1 hidden sm:block"></div>

          {/* View Mode Toggle */}
          <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-lg">
             <button
               onClick={() => setViewMode('TEACHERS')}
               className={`px-3 py-1.5 text-xs sm:text-sm rounded-md flex items-center gap-2 transition-all ${viewMode === 'TEACHERS' ? 'bg-white dark:bg-gray-600 shadow text-primary-700 dark:text-primary-300 font-bold' : 'text-gray-500 dark:text-gray-400'}`}
             >
               <Users size={16} />
               <span className="hidden sm:inline">المعلمين</span>
             </button>
             <button
               onClick={() => setViewMode('CLASSES')}
               className={`px-3 py-1.5 text-xs sm:text-sm rounded-md flex items-center gap-2 transition-all ${viewMode === 'CLASSES' ? 'bg-white dark:bg-gray-600 shadow text-primary-700 dark:text-primary-300 font-bold' : 'text-gray-500 dark:text-gray-400'}`}
             >
               <LayoutGrid size={16} />
               <span className="hidden sm:inline">الفصول</span>
             </button>
          </div>

          {/* Day Selector */}
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-lg overflow-x-auto max-w-full flex-1 xl:flex-none custom-scrollbar">
            {days.map((day, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedDayIndex(idx)}
                className={`px-3 py-1.5 text-xs rounded-md transition-all whitespace-nowrap flex-1 text-center min-w-[50px] ${
                  selectedDayIndex === idx 
                  ? 'bg-white dark:bg-gray-600 text-primary-700 dark:text-primary-300 shadow-sm font-bold' 
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                {day}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* --- SCREEN TABLE VIEW (Existing) --- */}
      <div className="overflow-auto border border-gray-200 dark:border-gray-700 rounded-lg flex-1 custom-scrollbar print:hidden">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 relative text-xs">
          <thead className="bg-gray-50 dark:bg-gray-700/50">
            <tr>
              <th className="px-4 py-3 text-right font-bold text-gray-500 dark:text-gray-300 uppercase w-48 sticky right-0 bg-gray-50 dark:bg-gray-800 z-20 border-l dark:border-gray-600 shadow-sm">
                {viewMode === 'TEACHERS' ? 'المعلم' : 'الفصل'}
              </th>
              {periods.map((p) => (
                <th key={p.id} className="px-2 py-3 text-center font-medium text-gray-500 dark:text-gray-300 uppercase min-w-[120px]">
                  {p.name}
                  <div className="text-[10px] font-light font-mono mt-1">{p.startTime}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
            {viewMode === 'TEACHERS' ? (
              // --- Teachers View ---
              filteredTeachers.length === 0 ? (
                 <tr><td colSpan={periods.length + 1} className="p-8 text-center text-gray-400 dark:text-gray-500">
                   {teachers.length === 0 ? 'لا يوجد معلمين مسجلين' : 'لا يوجد معلمين يطابقون شروط التصفية'}
                 </td></tr>
              ) : (
                filteredTeachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30 transition-colors group">
                    <td className="px-4 py-3 whitespace-nowrap font-bold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800 sticky right-0 z-10 border-l border-gray-100 dark:border-gray-700 shadow-sm group-hover:bg-gray-100 dark:group-hover:bg-gray-700 transition-colors">
                       <div className="flex items-center gap-2">
                         <div className={`w-2 h-2 rounded-full ${teacher.status === 'ORIGINAL' ? 'bg-green-400' : 'bg-orange-400'}`}></div>
                         <span className="truncate">{teacher.name}</span>
                       </div>
                       <div className="text-[10px] font-normal text-gray-400 mt-1 mr-4">{teacher.subject}</div>
                    </td>
                    {periods.map((period, pIndex) => {
                       const cellData = getCellDataForTeacher(teacher.id, period.id, selectedDayIndex);

                       // Handle spanned items rendering (horizontal)
                       if (pIndex > 0) {
                          const prevPeriod = periods[pIndex - 1];
                          const prevData = getCellDataForTeacher(teacher.id, prevPeriod.id, selectedDayIndex);
                          if (prevData && prevData.periodSpan === 2) {
                             return null;
                          }
                       }

                       if (!cellData) {
                          return <td key={period.id} className="px-2 py-2 border-l border-gray-50 dark:border-gray-700 bg-gray-50/30 dark:bg-black/10"></td>;
                       }

                       const isSub = cellData.isSubstitute;
                       const styleClass = isSub 
                        ? 'bg-orange-100 border-orange-200 text-orange-900 dark:bg-orange-900/40 dark:border-orange-700 dark:text-orange-200' 
                        : 'bg-white border-gray-200 text-gray-800 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 shadow-sm';

                       return (
                         <td key={period.id} colSpan={cellData.periodSpan || 1} className="px-2 py-2 border-l border-gray-50 dark:border-gray-700">
                            <div className={`p-2 rounded-lg text-xs border ${styleClass} h-full`}>
                               <div className="font-bold truncate">{cellData.className}</div>
                               <div className="text-[10px] opacity-80 truncate">{cellData.subject}</div>
                               {isSub && (
                                  <div className="text-[9px] text-orange-700 dark:text-orange-300 mt-1 border-t border-orange-200 pt-0.5">
                                    بدل: {cellData.originalTeacherName?.split(' ')[0]}
                                  </div>
                               )}
                            </div>
                         </td>
                       );
                    })}
                  </tr>
                ))
              )
            ) : (
              // --- Classes View ---
              classes.length === 0 ? (
                 <tr><td colSpan={periods.length + 1} className="p-8 text-center text-gray-400 dark:text-gray-500">لا توجد فصول مسجلة</td></tr>
              ) : (
                classes.map((cls) => (
                  <tr key={cls.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30">
                    <td className="px-4 py-3 whitespace-nowrap font-bold text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800 sticky right-0 z-10 border-l border-gray-100 dark:border-gray-700 shadow-sm">
                      {cls.name}
                    </td>
                    {periods.map((period, pIndex) => {
                      const cellData = getCellDataForClass(cls.id, period.id, selectedDayIndex);
                      const teacherName = teachers.find(t => t.id === cellData?.teacherId)?.name || 'Unknown';

                      if (pIndex > 0) {
                         const prevPeriod = periods[pIndex - 1];
                         const prevData = getCellDataForClass(cls.id, prevPeriod.id, selectedDayIndex);
                         if (prevData && prevData.periodSpan === 2) {
                           return null; 
                         }
                      }

                      const isSub = cellData?.isSubstitute;
                      const styleClass = isSub 
                        ? 'bg-orange-100 border-orange-200 text-orange-900 dark:bg-orange-900/40 dark:border-orange-700 dark:text-orange-200' 
                        : (cellData?.periodSpan === 2 
                            ? 'bg-purple-50 border-purple-100 text-purple-900 dark:bg-purple-900/30 dark:border-purple-800 dark:text-purple-200' 
                            : 'bg-blue-50 border-blue-100 text-blue-900 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-200');

                      return (
                        <td 
                          key={period.id} 
                          colSpan={cellData?.periodSpan || 1}
                          className="px-2 py-2 text-center border-l border-gray-50 dark:border-gray-700"
                        >
                          {cellData ? (
                            <div className={`p-2 rounded text-xs border ${styleClass} relative shadow-sm`}>
                              <div className="font-bold truncate">{cellData.subject}</div>
                              <div className="text-[10px] opacity-90 truncate">{teacherName}</div>
                              {isSub && (
                                <div className="text-[9px] text-orange-700 dark:text-orange-300 mt-1 border-t border-orange-200 dark:border-orange-700 pt-0.5">
                                  (بدل {cellData.originalTeacherName?.split(' ')[0]})
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-gray-300 dark:text-gray-600 text-xs">-</div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
