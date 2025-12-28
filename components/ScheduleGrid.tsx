
import React, { useState } from 'react';
import { Period, ScheduleItem, AppSettings } from '../types';
import { Edit2, Plus, Lock, GripVertical, UserX, Calendar, Info } from 'lucide-react';

interface ScheduleGridProps {
  scheduleItems: ScheduleItem[];
  isEditable: boolean;
  onEditSlot?: (dayIndex: number, periodId: string, currentItem?: ScheduleItem) => void;
  onMoveItem?: (sourceItem: ScheduleItem, targetDayIndex: number, targetPeriodId: string) => void;
  settings: AppSettings;
  days: string[];
  periods: Period[];
  unavailableDays: number[];
  isLocked?: boolean;
  todayIndex?: number;
}

export const ScheduleGrid: React.FC<ScheduleGridProps> = ({ 
  scheduleItems, isEditable, onEditSlot, onMoveItem, settings, days, periods, unavailableDays, isLocked, todayIndex
}) => {
  const [dragOverTarget, setDragOverTarget] = useState<{day: number, period: string} | null>(null);
  
  const getItem = (dayIndex: number, periodId: string) => {
    return scheduleItems.find(item => item.dayIndex === dayIndex && item.periodId === periodId);
  };

  const handleDragStart = (e: React.DragEvent, item: ScheduleItem) => {
    if (!isEditable) return;
    e.dataTransfer.setData('application/json', JSON.stringify(item));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, dayIndex: number, periodId: string) => {
    e.preventDefault(); // Necessary to allow dropping
    if (isEditable && !isLocked) {
       setDragOverTarget({ day: dayIndex, period: periodId });
    }
  };

  const handleDragLeave = () => {
    setDragOverTarget(null);
  };

  const handleDrop = (e: React.DragEvent, dayIndex: number, periodId: string) => {
    e.preventDefault();
    setDragOverTarget(null);
    
    if (!isEditable || isLocked || !onMoveItem) return;

    try {
      const data = e.dataTransfer.getData('application/json');
      if (data) {
        const sourceItem = JSON.parse(data) as ScheduleItem;
        onMoveItem(sourceItem, dayIndex, periodId);
      }
    } catch (error) {
      console.error('Failed to parse drag data', error);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors duration-200">
      {isLocked && (
         <div className="bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 px-4 py-2 text-sm flex items-center justify-center gap-2 border-b border-amber-100 dark:border-amber-800">
           <Lock size={14} />
           هذا الجدول مجمد حالياً. لا يمكن إجراء تعديلات عليه.
         </div>
      )}
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-500 dark:text-gray-300 uppercase w-24 sticky right-0 bg-gray-50 dark:bg-gray-700 z-10">اليوم</th>
              {periods.map((p) => (
                <th key={p.id} className="px-4 py-3 text-center text-xs font-bold text-gray-500 dark:text-gray-300 uppercase min-w-[140px]">
                  <div className="flex flex-col items-center">
                    <span>{p.name}</span>
                    <span className="text-[10px] font-normal text-gray-400 mt-0.5 dir-ltr font-mono">{p.startTime} - {p.endTime}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {days.map((day, dayIdx) => {
               const isUnavailable = unavailableDays.includes(dayIdx);
               const isToday = todayIndex === dayIdx;

               return (
                <tr key={dayIdx} className={`${isUnavailable ? 'bg-gray-50/50 dark:bg-gray-900/50' : ''} ${isToday ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}>
                  <td className={`px-4 py-4 whitespace-nowrap text-sm font-bold sticky right-0 z-10 border-l border-gray-100 dark:border-gray-700 ${isUnavailable ? 'text-gray-400 bg-gray-50 dark:bg-gray-900 dark:text-gray-500' : (isToday ? 'text-primary-700 dark:text-primary-400 bg-blue-50 dark:bg-gray-800' : 'text-gray-900 dark:text-white bg-white dark:bg-gray-800')}`}>
                    <div className="flex items-center gap-2">
                      {day}
                      {isToday && <span className="w-2 h-2 bg-primary-500 rounded-full animate-pulse" title="اليوم"></span>}
                    </div>
                    {isUnavailable && <span className="text-[10px] block font-normal text-red-400 mt-1">يوم تفرغ</span>}
                  </td>
                  
                  {periods.map((period, pIdx) => {
                    const item = getItem(dayIdx, period.id);
                    
                    // Handle spanned items rendering
                    if (pIdx > 0) {
                       const prevPeriod = periods[pIdx - 1];
                       const prevItem = getItem(dayIdx, prevPeriod.id);
                       if (prevItem && prevItem.periodSpan > 1) {
                         return null; // Don't render this cell, previous one spans here
                       }
                    }

                    const isDragOver = dragOverTarget?.day === dayIdx && dragOverTarget?.period === period.id;
                    const isSub = item?.isSubstitute;

                    return (
                      <td 
                        key={period.id}
                        colSpan={item?.periodSpan || 1}
                        onDragOver={(e) => handleDragOver(e, dayIdx, period.id)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, dayIdx, period.id)}
                        className={`
                          px-2 py-2 relative transition-all duration-200 border-l border-gray-100 dark:border-gray-700
                          ${isDragOver ? 'bg-primary-50 dark:bg-primary-900/20 ring-2 ring-inset ring-primary-400' : ''}
                          ${isUnavailable ? 'bg-gray-50/50 dark:bg-black/20' : ''}
                        `}
                      >
                        {item ? (
                          <div 
                            draggable={isEditable && !isLocked}
                            onDragStart={(e) => handleDragStart(e, item)}
                            className={`
                              relative group rounded-lg p-3 border shadow-sm h-24 flex flex-col justify-between transition-all
                              ${isEditable && !isLocked ? 'cursor-grab active:cursor-grabbing hover:shadow-md' : ''}
                              ${isSub 
                                ? 'bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800/50' 
                                : 'bg-white border-gray-200 dark:bg-gray-700 dark:border-gray-600 hover:border-primary-200 dark:hover:border-primary-500'
                              }
                              ${item.periodSpan > 1 ? 'bg-purple-50 border-purple-200 dark:bg-purple-900/20 dark:border-purple-800' : ''}
                            `}
                          >
                            <div className="flex justify-between items-start">
                              <span className={`font-bold text-sm truncate ${isSub ? 'text-orange-800 dark:text-orange-200' : 'text-gray-900 dark:text-white'}`}>
                                {item.subject}
                              </span>
                              {isEditable && !isLocked && (
                                <GripVertical size={14} className="text-gray-300 opacity-0 group-hover:opacity-100" />
                              )}
                            </div>
                            
                            <div className="text-xs space-y-1">
                               <div className={`${isSub ? 'text-orange-600 dark:text-orange-300' : 'text-gray-600 dark:text-gray-300'}`}>
                                 {item.className}
                               </div>
                               {item.room && (
                                 <div className="text-gray-400 dark:text-gray-500 truncate flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-gray-300"></span>
                                    {item.room}
                                 </div>
                               )}
                            </div>

                            {isSub && (
                               <div className="absolute top-0 right-0 bg-orange-500 text-white text-[9px] px-1.5 py-0.5 rounded-bl-lg rounded-tr-lg flex items-center gap-1 shadow-sm">
                                  <UserX size={10} />
                                  بدل: {item.originalTeacherName?.split(' ')[0]}
                               </div>
                            )}

                            {isEditable && !isLocked && onEditSlot && (
                              <button 
                                onClick={(e) => { e.stopPropagation(); onEditSlot(dayIdx, period.id, item); }}
                                className="absolute bottom-2 left-2 p-1.5 bg-gray-100 dark:bg-gray-600 hover:bg-primary-50 dark:hover:bg-primary-900/50 text-gray-500 hover:text-primary-600 dark:text-gray-300 dark:hover:text-primary-400 rounded-md opacity-0 group-hover:opacity-100 transition-all shadow-sm"
                              >
                                <Edit2 size={14} />
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="h-24 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-center group hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                            {!isUnavailable && isEditable && !isLocked && onEditSlot && (
                              <button 
                                onClick={() => onEditSlot(dayIdx, period.id)}
                                className="text-gray-300 group-hover:text-primary-500 transition-colors p-2"
                              >
                                <Plus size={20} />
                              </button>
                            )}
                            {isUnavailable && (
                               <span className="text-gray-200 dark:text-gray-700 text-xs rotate-45 select-none">غير متاح</span>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
               );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
