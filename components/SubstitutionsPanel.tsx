
import React, { useState } from 'react';
import { Teacher, TeacherSchedule, Period, ScheduleItem } from '../types';
import { UserX, Calendar, ArrowRight, UserCheck, AlertCircle } from 'lucide-react';

interface SubstitutionsPanelProps {
  teachers: Teacher[];
  schedules: TeacherSchedule[];
  days: string[];
  periods: Period[];
  onAddSubstitute: (targetTeacherId: string, item: ScheduleItem) => void;
}

export const SubstitutionsPanel: React.FC<SubstitutionsPanelProps> = ({
  teachers, schedules, days, periods, onAddSubstitute
}) => {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [absentTeacherId, setAbsentTeacherId] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<{item: ScheduleItem, periodName: string} | null>(null);

  const absentTeacher = teachers.find(t => t.id === absentTeacherId);
  const absentSchedule = schedules.find(s => s.teacherId === absentTeacherId);

  // Filter items for the selected day
  const dailyItems = absentSchedule?.items.filter(i => i.dayIndex === selectedDayIndex) || [];

  // Find available teachers for the selected slot
  const getAvailableTeachers = () => {
    if (!selectedSlot) return [];

    return teachers.filter(t => {
      // Exclude the absent teacher
      if (t.id === absentTeacherId) return false;
      
      // Check if this teacher is free at this slot
      const tSchedule = schedules.find(s => s.teacherId === t.id);
      if (!tSchedule) return true; // No schedule means free

      const hasConflict = tSchedule.items.some(i => 
        i.dayIndex === selectedDayIndex && i.periodId === selectedSlot.item.periodId
      );
      
      // Also check unavailability
      const isUnavailable = t.unavailableDays && t.unavailableDays.includes(selectedDayIndex);

      return !hasConflict && !isUnavailable;
    }).sort((a, b) => {
        // Sort: Teachers with fewer classes this day come first (simple load balancing)
        const aCount = schedules.find(s => s.teacherId === a.id)?.items.filter(i => i.dayIndex === selectedDayIndex).length || 0;
        const bCount = schedules.find(s => s.teacherId === b.id)?.items.filter(i => i.dayIndex === selectedDayIndex).length || 0;
        return aCount - bCount;
    });
  };

  const handleAssign = (teacherId: string) => {
    if (!selectedSlot || !absentTeacher) return;

    // Create the substitute item
    const newItem: ScheduleItem = {
      ...selectedSlot.item,
      isSubstitute: true,
      originalTeacherId: absentTeacher.id,
      originalTeacherName: absentTeacher.name
    };

    onAddSubstitute(teacherId, newItem);
    setSelectedSlot(null); // Close modal
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 min-h-[600px]">
      <div className="flex items-center gap-3 mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
        <div className="bg-orange-100 dark:bg-orange-900/30 p-2 rounded-lg text-orange-600 dark:text-orange-400">
          <UserX size={24} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">إدارة حصص الاحتياطي</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">توزيع جدول المعلمين الغائبين على المعلمين المتاحين</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left: Controls & Absent Teacher Selection */}
        <div className="md:col-span-4 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">1. اختر اليوم</label>
            <div className="flex flex-wrap gap-2">
              {days.map((day, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedDayIndex(idx)}
                  className={`px-3 py-2 text-sm rounded-lg border transition-all ${
                    selectedDayIndex === idx 
                    ? 'bg-orange-50 border-orange-200 text-orange-700 font-bold dark:bg-orange-900/30 dark:border-orange-700 dark:text-orange-300' 
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-700'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div>
             <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">2. اختر المعلم الغائب</label>
             <select
               value={absentTeacherId}
               onChange={(e) => setAbsentTeacherId(e.target.value)}
               className="w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
             >
               <option value="">-- اختر المعلم --</option>
               {teachers.map(t => (
                 <option key={t.id} value={t.id}>{t.name}</option>
               ))}
             </select>
          </div>

          {absentTeacher && (
             <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-100 dark:border-red-800 flex items-start gap-3">
               <AlertCircle className="text-red-500 shrink-0 mt-1" size={20} />
               <div>
                 <p className="text-sm font-bold text-red-800 dark:text-red-300">تنبيه</p>
                 <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                   سيتم عرض حصص هذا المعلم لليوم المحدد لتتمكن من توزيعها. الجدول الأصلي للمعلم لن يحذف، ولكن سيتم تكرار الحصص كـ "احتياطي" للمعلمين المختارين.
                 </p>
               </div>
             </div>
          )}
        </div>

        {/* Right: Classes Distribution */}
        <div className="md:col-span-8">
           <h3 className="font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2">
             <Calendar size={18} />
             جدول حصص {absentTeacher ? absentTeacher.name : '...'} ليوم {days[selectedDayIndex]}
           </h3>

           {!absentTeacher ? (
             <div className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl p-12 text-center text-gray-400">
               الرجاء اختيار المعلم الغائب لعرض جدوله
             </div>
           ) : dailyItems.length === 0 ? (
             <div className="bg-gray-50 dark:bg-gray-700/50 p-8 rounded-xl text-center text-gray-500 dark:text-gray-400">
               لا توجد حصص لهذا المعلم في هذا اليوم.
             </div>
           ) : (
             <div className="space-y-3">
               {dailyItems.map((item, idx) => {
                 const periodName = periods.find(p => p.id === item.periodId)?.name || item.periodId;
                 // Check if this class is already covered
                 const isAlreadyAssigned = schedules.some(s => 
                   s.teacherId !== absentTeacherId && 
                   s.items.some(i => i.isSubstitute && i.originalTeacherId === absentTeacherId && i.dayIndex === selectedDayIndex && i.periodId === item.periodId)
                 );

                 return (
                   <div key={idx} className={`flex items-center justify-between p-4 rounded-lg border transition-all ${isAlreadyAssigned ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' : 'bg-white border-gray-200 dark:bg-gray-700 dark:border-gray-600'}`}>
                     <div className="flex items-center gap-4">
                       <div className="bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 font-bold px-3 py-1.5 rounded text-sm">
                         {periodName}
                       </div>
                       <div>
                         <div className="font-bold text-gray-900 dark:text-white">{item.subject}</div>
                         <div className="text-xs text-gray-500 dark:text-gray-400">فصل {item.className}</div>
                       </div>
                     </div>
                     
                     {isAlreadyAssigned ? (
                        <span className="text-green-600 dark:text-green-400 text-xs font-bold flex items-center gap-1">
                          <UserCheck size={14} />
                          تم التوزيع
                        </span>
                     ) : (
                        <button 
                          onClick={() => setSelectedSlot({item, periodName})}
                          className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors shadow-sm"
                        >
                          توزيع الحصة
                          <ArrowRight size={14} />
                        </button>
                     )}
                   </div>
                 );
               })}
             </div>
           )}
        </div>
      </div>

      {/* Available Teachers Modal */}
      {selectedSlot && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
             <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-700/50">
               <h3 className="font-bold text-gray-800 dark:text-white">اختر معلم الاحتياطي</h3>
               <button onClick={() => setSelectedSlot(null)} className="text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 p-1 rounded">
                 ✕
               </button>
             </div>
             
             <div className="p-4 bg-orange-50 dark:bg-orange-900/20 border-b border-orange-100 dark:border-orange-800/50">
               <div className="flex justify-between items-center text-sm text-orange-800 dark:text-orange-200">
                 <span>الحصة: <strong>{selectedSlot.periodName}</strong></span>
                 <span>المادة: <strong>{selectedSlot.item.subject}</strong></span>
                 <span>الفصل: <strong>{selectedSlot.item.className}</strong></span>
               </div>
             </div>

             <div className="p-2 overflow-y-auto flex-1">
               <div className="text-xs text-gray-400 px-2 py-2">المعلمين المتاحين (ليس لديهم حصص في هذا التوقيت):</div>
               <div className="space-y-1">
                 {getAvailableTeachers().map(t => {
                   const dailyLoad = schedules.find(s => s.teacherId === t.id)?.items.filter(i => i.dayIndex === selectedDayIndex).length || 0;
                   
                   return (
                     <button 
                       key={t.id}
                       onClick={() => handleAssign(t.id)}
                       className="w-full text-right flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors border border-transparent hover:border-gray-100 dark:hover:border-gray-600 group"
                     >
                       <div className="flex items-center gap-3">
                         <img src={t.avatar} className="w-8 h-8 rounded-full" alt="" />
                         <div>
                           <div className="font-bold text-sm text-gray-800 dark:text-gray-200">{t.name}</div>
                           <div className="text-xs text-gray-500 dark:text-gray-400">{t.subject}</div>
                         </div>
                       </div>
                       <div className="flex items-center gap-2">
                         <span className="text-[10px] bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">
                           حصص اليوم: {dailyLoad}
                         </span>
                         <span className="opacity-0 group-hover:opacity-100 text-orange-600 bg-orange-50 px-2 py-1 rounded text-xs font-bold transition-opacity">
                           اختيار
                         </span>
                       </div>
                     </button>
                   );
                 })}
                 {getAvailableTeachers().length === 0 && (
                   <div className="text-center p-8 text-gray-400 text-sm">
                     لا يوجد معلمين متاحين في هذا التوقيت.
                   </div>
                 )}
               </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};
