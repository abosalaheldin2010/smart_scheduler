
import React, { useState, useMemo } from 'react';
import { Teacher, SchoolClass, Subject, Assignment } from '../types';
import { Plus, Trash2, AlertCircle, CheckCircle2, Calculator, BarChart2, LayoutList, Users, Briefcase, Lock } from 'lucide-react';

interface AssignmentsPanelProps {
  teachers: Teacher[];
  classes: SchoolClass[];
  subjects: Subject[];
  assignments: Assignment[];
  onUpdateAssignments: (assignments: Assignment[]) => void;
  onAssignmentAdded?: (teacherId: string, className: string, count: number) => void;
  isReadOnly?: boolean;
}

export const AssignmentsPanel: React.FC<AssignmentsPanelProps> = ({
  teachers, classes, subjects, assignments, onUpdateAssignments, onAssignmentAdded, isReadOnly = false
}) => {
  const [activeTab, setActiveTab] = useState<'MANAGE' | 'OVERVIEW'>('MANAGE');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  
  // New Assignment Form State
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [targetCount, setTargetCount] = useState(1);
  const [periodType, setPeriodType] = useState<'SINGLE' | 'DOUBLE'>('SINGLE');

  // --- Calculations ---

  // Calculate total load for ALL teachers
  const teacherLoads = useMemo(() => {
    const loads: Record<string, number> = {};
    teachers.forEach(t => loads[t.id] = 0);
    assignments.forEach(a => {
      if (loads[a.teacherId] !== undefined) loads[a.teacherId] += a.targetWeeklyCount;
    });
    return loads;
  }, [assignments, teachers]);

  // Calculate total load for ALL classes
  const classLoads = useMemo(() => {
    const loads: Record<string, number> = {};
    classes.forEach(c => loads[c.id] = 0);
    assignments.forEach(a => {
      if (loads[a.classId] !== undefined) loads[a.classId] += a.targetWeeklyCount;
    });
    return loads;
  }, [assignments, classes]);

  // Derived state for current selection
  const selectedTeacher = teachers.find(t => t.id === selectedTeacherId);
  const teacherAssignments = assignments.filter(a => a.teacherId === selectedTeacherId);
  const totalAssignedToSelected = teacherLoads[selectedTeacherId] || 0;
  
  const quota = selectedTeacher?.officialQuota || 0;
  const remainder = quota - totalAssignedToSelected;
  const isOvertime = totalAssignedToSelected > quota;

  // --- Handlers ---

  const handleAddAssignment = () => {
    if (isReadOnly || !selectedTeacherId || !selectedClassId || !selectedSubjectId) return;
    
    // Check if adding this exceeds class max periods (optional warning)
    const cls = classes.find(c => c.id === selectedClassId);
    const currentClassLoad = classLoads[selectedClassId] || 0;
    
    // If double period, ensure count is even logic or just count total periods
    const periodsToAdd = periodType === 'DOUBLE' ? targetCount * 2 : targetCount;

    if (cls && currentClassLoad + periodsToAdd > cls.maxWeeklyPeriods) {
       if (!window.confirm(`تنبيه: هذا الفصل سيتجاوز النصاب الأسبوعي (${cls.maxWeeklyPeriods}). الحالي: ${currentClassLoad}. هل تريد الاستمرار؟`)) {
         return;
       }
    }

    const newAssignment: Assignment = {
      id: Date.now().toString(),
      teacherId: selectedTeacherId,
      classId: selectedClassId,
      subjectId: selectedSubjectId,
      targetWeeklyCount: periodsToAdd, // Store total periods
      periodType: periodType
    };
    
    onUpdateAssignments([...assignments, newAssignment]);

    if (onAssignmentAdded) {
      const clsName = classes.find(c => c.id === selectedClassId)?.name || 'فصل';
      onAssignmentAdded(selectedTeacherId, clsName, periodsToAdd);
    }

    // Reset non-teacher fields for quick entry
    setSelectedClassId('');
  };

  const handleRemoveAssignment = (id: string) => {
    if (isReadOnly) return;
    onUpdateAssignments(assignments.filter(a => a.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg text-blue-600 dark:text-blue-400">
              <Calculator size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">الإسناد وتوزيع الحصص</h2>
              <p className="text-gray-500 dark:text-gray-400 text-sm">إدارة نصاب المعلمين وتوزيع الفصول</p>
            </div>
          </div>

          <div className="flex bg-gray-100 dark:bg-gray-700/50 p-1 rounded-lg">
             <button
               onClick={() => setActiveTab('MANAGE')}
               className={`px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'MANAGE' ? 'bg-white dark:bg-gray-600 text-primary-600 dark:text-primary-300 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}
             >
               <LayoutList size={16} />
               التوزيع الحالي
             </button>
             <button
               onClick={() => setActiveTab('OVERVIEW')}
               className={`px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'OVERVIEW' ? 'bg-white dark:bg-gray-600 text-primary-600 dark:text-primary-300 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}
             >
               <BarChart2 size={16} />
               نظرة عامة
             </button>
          </div>
        </div>

        {isReadOnly && (
          <div className="bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 p-3 rounded-lg text-sm flex items-center gap-2 mb-4">
            <Lock size={16} />
            وضع القراءة فقط: ليس لديك صلاحية لتعديل الإسناد، يمكنك الاطلاع فقط.
          </div>
        )}

        {/* --- MANAGE TAB --- */}
        {activeTab === 'MANAGE' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fadeIn">
            {/* Left Column: Teacher Selection & Stats */}
            <div className="md:col-span-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">اختر المعلم (المسند / النصاب)</label>
                <select 
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full p-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg"
                >
                  {teachers.map(t => {
                    const load = teacherLoads[t.id] || 0;
                    return (
                      <option key={t.id} value={t.id}>
                        {t.name} ({load}/{t.officialQuota})
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedTeacher && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                  <div className="flex items-center gap-3 mb-3">
                    <img src={selectedTeacher.avatar} className="w-12 h-12 rounded-full" alt="" />
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white">{selectedTeacher.name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{selectedTeacher.subject}</div>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">النصاب القانوني:</span>
                      <span className="font-bold text-gray-900 dark:text-white">{quota} حصة</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">إجمالي المسند:</span>
                      <span className={`font-bold ${isOvertime ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                        {totalAssignedToSelected} حصة
                      </span>
                    </div>
                    
                    {/* Visual Progress Bar for Teacher */}
                    <div className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden mt-1">
                       <div 
                         className={`h-full ${isOvertime ? 'bg-red-500' : 'bg-green-500'}`} 
                         style={{ width: `${Math.min(100, (totalAssignedToSelected / quota) * 100)}%` }}
                       ></div>
                    </div>

                    <div className="pt-2 border-t border-gray-200 dark:border-gray-600 flex justify-between items-center mt-2">
                      <span className="text-gray-600 dark:text-gray-400 font-medium">الرصيد / الزيادة:</span>
                      {isOvertime ? (
                        <span className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-2 py-1 rounded text-xs font-bold flex items-center gap-1">
                          <AlertCircle size={12} />
                          +{totalAssignedToSelected - quota} (فوق النصاب)
                        </span>
                      ) : (
                          <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-1 rounded text-xs font-bold flex items-center gap-1">
                          <CheckCircle2 size={12} />
                          متبقي {remainder}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Assignment Management */}
            <div className="md:col-span-8">
              {!isReadOnly && (
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border border-gray-200 dark:border-gray-600 mb-4">
                  <h4 className="font-bold text-sm text-gray-700 dark:text-gray-200 mb-3">إضافة إسناد جديد</h4>
                  <div className="flex flex-wrap gap-3 items-end">
                    <div className="flex-1 min-w-[120px]">
                      <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">الفصل</label>
                      <select 
                          value={selectedClassId} 
                          onChange={e => setSelectedClassId(e.target.value)}
                          className="w-full p-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded text-sm"
                        >
                          <option value="">اختر الفصل...</option>
                          {classes.map(c => {
                            const cLoad = classLoads[c.id] || 0;
                            return (
                              <option key={c.id} value={c.id}>
                                {c.name} ({cLoad}/{c.maxWeeklyPeriods})
                              </option>
                            );
                          })}
                      </select>
                    </div>
                    <div className="flex-1 min-w-[120px]">
                      <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">المادة</label>
                      <select 
                          value={selectedSubjectId} 
                          onChange={e => setSelectedSubjectId(e.target.value)}
                          className="w-full p-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded text-sm"
                        >
                          <option value="">اختر المادة...</option>
                          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div className="w-24">
                      <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">
                        {periodType === 'DOUBLE' ? 'عدد الفترات' : 'عدد الحصص'}
                      </label>
                      <input 
                          type="number" 
                          min="1"
                          value={targetCount}
                          onChange={e => setTargetCount(parseInt(e.target.value))}
                          className="w-full p-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded text-sm"
                      />
                    </div>
                    <div className="w-28">
                      <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">نوع الحصة</label>
                      <select 
                          value={periodType} 
                          onChange={e => setPeriodType(e.target.value as 'SINGLE' | 'DOUBLE')}
                          className="w-full p-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded text-sm"
                        >
                          <option value="SINGLE">مفردة</option>
                          <option value="DOUBLE">مزدوجة</option>
                      </select>
                    </div>
                    <button 
                      onClick={handleAddAssignment}
                      className="bg-primary-600 text-white p-2 rounded hover:bg-primary-700 h-[38px] flex items-center"
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto border border-gray-200 dark:border-gray-600 rounded-lg">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-600 bg-white dark:bg-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300">الفصل</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300">المادة</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300">الحصص</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300">النوع</th>
                      {!isReadOnly && <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300">إجراء</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                    {teacherAssignments.length === 0 ? (
                      <tr>
                        <td colSpan={isReadOnly ? 4 : 5} className="p-6 text-center text-gray-400 text-sm">
                          لا يوجد فصول مسندة لهذا المعلم بعد.
                        </td>
                      </tr>
                    ) : (
                      teacherAssignments.map(assign => {
                        const cls = classes.find(c => c.id === assign.classId);
                        const sub = subjects.find(s => s.id === assign.subjectId);
                        return (
                          <tr key={assign.id}>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">{cls?.name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">{sub?.name}</td>
                            <td className="px-4 py-3 text-sm">
                              <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-md font-bold">
                                {assign.targetWeeklyCount}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm">
                               {assign.periodType === 'DOUBLE' 
                                 ? <span className="text-purple-600 text-xs font-bold bg-purple-50 px-2 py-0.5 rounded border border-purple-100">مزدوجة</span> 
                                 : <span className="text-gray-500 text-xs">مفردة</span>
                               }
                            </td>
                            {!isReadOnly && (
                              <td className="px-4 py-3">
                                <button 
                                  onClick={() => handleRemoveAssignment(assign.id)}
                                  className="text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 p-1 rounded"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* --- OVERVIEW TAB --- */}
        {activeTab === 'OVERVIEW' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-fadeIn">
            {/* Same Overview Code as before... */}
             {/* Teachers Workload */}
             <div className="bg-gray-50 dark:bg-gray-700/30 rounded-lg p-5 border border-gray-200 dark:border-gray-600">
              <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                <Users className="text-primary-600" size={20} />
                نظرة عامة على أحمال المعلمين
              </h3>
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                {teachers.sort((a,b) => (teacherLoads[b.id]||0) - (teacherLoads[a.id]||0)).map(t => {
                   const load = teacherLoads[t.id] || 0;
                   const percentage = Math.min(100, (load / t.officialQuota) * 100);
                   const isOver = load > t.officialQuota;
                   
                   return (
                     <div key={t.id} className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-100 dark:border-gray-700 shadow-sm">
                       <div className="flex justify-between items-center mb-1.5">
                         <div className="flex items-center gap-2">
                           <img src={t.avatar} className="w-6 h-6 rounded-full" alt="" />
                           <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{t.name}</span>
                         </div>
                         <span className={`text-xs font-bold ${isOver ? 'text-red-600' : 'text-gray-500'}`}>
                           {load} / {t.officialQuota}
                         </span>
                       </div>
                       <div className="w-full h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                         <div 
                           className={`h-full rounded-full ${isOver ? 'bg-red-500' : 'bg-primary-500'}`}
                           style={{ width: `${percentage}%` }}
                         ></div>
                       </div>
                       {isOver && <div className="text-[10px] text-red-500 mt-1">تجاوز النصاب بـ {load - t.officialQuota} حصة</div>}
                     </div>
                   )
                })}
              </div>
            </div>

            {/* Classes Workload */}
            <div className="bg-gray-50 dark:bg-gray-700/30 rounded-lg p-5 border border-gray-200 dark:border-gray-600">
              <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                <Briefcase className="text-blue-600" size={20} />
                توزيع حصص الفصول
              </h3>
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                {classes.map(c => {
                   const load = classLoads[c.id] || 0;
                   const percentage = Math.min(100, (load / c.maxWeeklyPeriods) * 100);
                   const isFull = load >= c.maxWeeklyPeriods;
                   const isOver = load > c.maxWeeklyPeriods;

                   return (
                     <div key={c.id} className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-100 dark:border-gray-700 shadow-sm">
                       <div className="flex justify-between items-center mb-1.5">
                         <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{c.name}</span>
                         <span className={`text-xs font-bold ${isOver ? 'text-red-600' : isFull ? 'text-green-600' : 'text-gray-500'}`}>
                           {load} / {c.maxWeeklyPeriods}
                         </span>
                       </div>
                       <div className="w-full h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                         <div 
                           className={`h-full rounded-full ${isOver ? 'bg-red-500' : isFull ? 'bg-green-500' : 'bg-blue-500'}`}
                           style={{ width: `${percentage}%` }}
                         ></div>
                       </div>
                     </div>
                   )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
