
import React from 'react';
import { ScheduleItem, Period } from '../types';
import { Clock, MapPin, CalendarCheck, Coffee, UserX } from 'lucide-react';

interface TodayOverviewProps {
  items: ScheduleItem[];
  periods: Period[];
  dayName: string;
  isOffDay: boolean;
  teacherName?: string;
}

export const TodayOverview: React.FC<TodayOverviewProps> = ({ items, periods, dayName, isOffDay, teacherName }) => {
  // Sort items based on period order
  const sortedItems = [...items].sort((a, b) => {
     const pIndexA = periods.findIndex(p => p.id === a.periodId);
     const pIndexB = periods.findIndex(p => p.id === b.periodId);
     return pIndexA - pIndexB;
  });

  // Calculate stats
  const totalClasses = sortedItems.length;
  const substituteClasses = sortedItems.filter(i => i.isSubstitute).length;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6 animate-fadeIn">
       <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
          <div>
            <h3 className="font-bold text-lg md:text-xl flex items-center gap-2 text-gray-900 dark:text-white">
                <CalendarCheck className="text-primary-600 dark:text-primary-400" />
                جدول اليوم: <span className="text-primary-600 dark:text-primary-400">{dayName}</span>
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mr-8">
               {teacherName ? `لدى ${teacherName}` : 'لديك'} {totalClasses} حصص اليوم {substituteClasses > 0 && <span className="text-orange-600 dark:text-orange-400">({substituteClasses} احتياطي)</span>}
            </p>
          </div>
       </div>
       
       {isOffDay ? (
          <div className="flex flex-col items-center justify-center p-8 bg-blue-50/50 dark:bg-gray-700/30 rounded-xl border border-blue-100 dark:border-gray-700 text-center">
             <div className="w-16 h-16 bg-blue-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-3 text-blue-500 dark:text-blue-300">
                <Coffee size={32} />
             </div>
             <h4 className="font-bold text-gray-800 dark:text-white text-lg">يوم عطلة!</h4>
             <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">لا توجد حصص دراسية مجدولة لهذا اليوم. استمتع بوقتك.</p>
          </div>
       ) : sortedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-gray-100 dark:border-gray-700 text-center">
             <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-3 text-gray-400">
                <Coffee size={32} />
             </div>
             <h4 className="font-bold text-gray-800 dark:text-white text-lg">يوم خالي</h4>
             <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
               {teacherName ? 'ليس لدى المعلم أي حصص مسجلة في هذا اليوم.' : 'ليس لديك أي حصص مسجلة في جدولك اليوم.'}
             </p>
          </div>
       ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
             {sortedItems.map((item, idx) => {
                const period = periods.find(p => p.id === item.periodId);
                if (!period) return null;
                
                const isSub = item.isSubstitute;
                
                return (
                   <div key={idx} className={`relative p-5 rounded-xl border transition-all hover:shadow-md group
                      ${isSub 
                        ? 'bg-orange-50 border-orange-200 dark:bg-orange-900/10 dark:border-orange-800/50' 
                        : 'bg-white border-gray-100 dark:bg-gray-700/50 dark:border-gray-600'
                      }
                      ${item.periodSpan === 2 ? 'md:col-span-2' : ''}
                   `}>
                      <div className="flex justify-between items-start mb-3">
                         <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                             isSub 
                             ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' 
                             : 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                         }`}>
                           {period.name}
                         </span>
                         <span className="text-xs text-gray-500 dark:text-gray-400 font-mono dir-ltr flex items-center gap-1 bg-white dark:bg-gray-800 px-2 py-1 rounded border border-gray-100 dark:border-gray-600">
                           <Clock size={12} className="text-primary-500" />
                           {period.startTime}
                         </span>
                      </div>
                      
                      <div className="mb-3">
                         <h4 className={`font-bold text-lg mb-1 ${isSub ? 'text-orange-900 dark:text-orange-100' : 'text-gray-900 dark:text-white'}`}>
                            {item.subject}
                         </h4>
                         <p className={`text-sm ${isSub ? 'text-orange-700 dark:text-orange-300' : 'text-gray-600 dark:text-gray-300'}`}>
                            فصل {item.className}
                         </p>
                      </div>

                      {isSub && (
                          <div className="mb-3 flex items-center gap-1.5 text-xs text-orange-600 dark:text-orange-300 bg-orange-100 dark:bg-orange-900/20 p-2 rounded-lg">
                             <UserX size={14} />
                             بدل: {item.originalTeacherName}
                          </div>
                      )}
                      
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-auto pt-2 border-t border-gray-50 dark:border-gray-600/50">
                        {item.room ? (
                            <>
                                <MapPin size={12} />
                                {item.room}
                            </>
                        ) : (
                            <span className="italic text-gray-300 dark:text-gray-500">لم يحدد مكان</span>
                        )}
                        {item.periodSpan === 2 && (
                            <span className="mr-auto bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 px-2 py-0.5 rounded text-[10px]">حصة مزدوجة</span>
                        )}
                      </div>
                   </div>
                )
             })}
          </div>
       )}
    </div>
  )
}
