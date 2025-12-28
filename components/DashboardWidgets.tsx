

import React, { useState, useEffect, useMemo } from 'react';
import { Period, AppSettings } from '../types';
import { Clock as ClockIcon, Calendar, Coffee, School, Moon } from 'lucide-react';

interface DashboardWidgetsProps {
  periods: Period[];
  settings?: AppSettings;
}

export const DashboardWidgets: React.FC<DashboardWidgetsProps> = ({ periods, settings }) => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- Date Formatting ---
  const hijriDate = useMemo(() => {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      weekday: 'long'
    }).format(now);
  }, [now]);

  const gregorianDate = useMemo(() => {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(now);
  }, [now]);

  // --- Clock Logic ---
  const seconds = now.getSeconds();
  const minutes = now.getMinutes();
  const hours = now.getHours();

  const secondDegrees = (seconds / 60) * 360;
  const minuteDegrees = ((minutes + seconds / 60) / 60) * 360;
  const hourDegrees = ((hours % 12 + minutes / 60) / 12) * 360;

  // --- Period Progress Logic ---
  const getPeriodStatus = () => {
    const currentTimeVal = hours * 60 + minutes; // minutes from midnight
    const currentSecondVal = seconds; 

    // Helper to parse "HH:MM:SS" or "HH:MM" to minutes
    const parseToMinutes = (timeStr: string) => {
      const [h, m] = timeStr.split(':').map(Number);
      return h * 60 + m;
    };

    for (const period of periods) {
      const start = parseToMinutes(period.startTime);
      const end = parseToMinutes(period.endTime);

      if (currentTimeVal >= start && currentTimeVal < end) {
        // We are INSIDE this period
        const totalDurationMinutes = end - start;
        const elapsedMinutes = currentTimeVal - start;
        const elapsedSeconds = elapsedMinutes * 60 + currentSecondVal;
        const totalDurationSeconds = totalDurationMinutes * 60;
        
        const progress = Math.min(100, Math.max(0, (elapsedSeconds / totalDurationSeconds) * 100));
        
        return {
          status: 'ACTIVE',
          period,
          progress,
          remainingMinutes: end - currentTimeVal
        };
      }
    }

    // Check for Breaks or Before/After School
    if (periods.length > 0) {
      const firstStart = parseToMinutes(periods[0].startTime);
      const lastEnd = parseToMinutes(periods[periods.length - 1].endTime);

      if (currentTimeVal < firstStart) {
         return { status: 'BEFORE_SCHOOL', next: periods[0].startTime };
      }
      if (currentTimeVal >= lastEnd) {
         return { status: 'AFTER_SCHOOL' };
      }
      
      // If we are here, we are likely in a break between periods
      return { status: 'BREAK' };
    }

    return { status: 'IDLE' };
  };

  const currentStatus = getPeriodStatus();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 animate-fadeIn">
      
      {/* 1. Combined School/Date/Time Card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700 relative overflow-hidden group flex flex-col gap-4 hover:shadow-md transition-shadow">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary-400 via-primary-500 to-primary-600"></div>
        
        {/* School Name Header */}
        <div className="w-full z-10 border-b border-gray-100 dark:border-gray-700 pb-4">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center justify-center sm:justify-start gap-3">
                <School className="text-primary-600 dark:text-primary-400" size={26} />
                {settings?.schoolName || "المدرسة الثانوية النموذجية"}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-center sm:text-right">نظام إدارة الجداول المدرسية</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 w-full z-10 flex-1 pt-2">
            {/* Date Section */}
            <div className="text-center sm:text-right flex-1">
               <div className="flex items-center justify-center sm:justify-start gap-2 text-primary-600 dark:text-primary-400 mb-2">
                 <Moon size={22} />
                 <span className="text-xs font-bold bg-primary-50 dark:bg-primary-900/20 px-3 py-1 rounded-full">التاريخ اليوم</span>
               </div>
               <h3 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white font-serif mb-3 leading-relaxed tracking-wide">{hijriDate}</h3>
               <div className="flex items-center justify-center sm:justify-start gap-2 text-gray-500 dark:text-gray-400 text-sm font-medium">
                 <Calendar size={18} />
                 <span>{gregorianDate} ميلادي</span>
               </div>
            </div>

            {/* Vertical Divider (Hidden on mobile) */}
            <div className="hidden sm:block w-px h-24 bg-gray-100 dark:bg-gray-700 mx-4"></div>

            {/* Clock Section */}
            <div className="flex items-center gap-6">
               <div className="text-center sm:text-left">
                  <div className="text-4xl font-bold text-gray-900 dark:text-white font-mono tracking-widest mb-1 dir-ltr">
                    {hours.toString().padStart(2, '0')}:{minutes.toString().padStart(2, '0')}
                    <span className="text-sm text-gray-400 ml-1 align-top">{seconds.toString().padStart(2, '0')}</span>
                  </div>
                  <div className="text-xs text-gray-400 flex items-center justify-center sm:justify-end gap-1 mt-1">
                    <ClockIcon size={12} />
                    <span>التوقيت المحلي</span>
                  </div>
               </div>

                {/* CSS/SVG Analog Clock */}
                <div className="relative w-24 h-24 shrink-0 rounded-full border-4 border-gray-100 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-inner flex items-center justify-center">
                  {/* Center Dot */}
                  <div className="absolute w-2.5 h-2.5 bg-primary-600 rounded-full z-20 shadow-sm"></div>
                  
                  {/* Hour Hand */}
                  <div 
                    className="absolute w-1.5 h-6 bg-gray-800 dark:bg-gray-200 rounded-full origin-bottom z-10"
                    style={{ bottom: '50%', transform: `rotate(${hourDegrees}deg)` }}
                  ></div>
                  
                  {/* Minute Hand */}
                  <div 
                    className="absolute w-1 h-8 bg-gray-600 dark:bg-gray-400 rounded-full origin-bottom z-10"
                    style={{ bottom: '50%', transform: `rotate(${minuteDegrees}deg)` }}
                  ></div>
                  
                  {/* Second Hand */}
                  <div 
                    className="absolute w-0.5 h-9 bg-primary-500 rounded-full origin-bottom z-10"
                    style={{ bottom: '50%', transform: `rotate(${secondDegrees}deg)` }}
                  ></div>

                  {/* Markers */}
                  {[...Array(12)].map((_, i) => (
                    <div 
                      key={i} 
                      className="absolute w-0.5 h-1.5 bg-gray-300 dark:bg-gray-500 origin-bottom"
                      style={{ 
                        top: '4px', 
                        left: '50%', 
                        transformOrigin: '50% 44px',
                        transform: `translateX(-50%) rotate(${i * 30}deg)` 
                      }}
                    ></div>
                  ))}
                </div>
            </div>
        </div>

        {/* Decorative Background Icon */}
        <div className="absolute -bottom-6 right-1/2 translate-x-1/2 sm:translate-x-0 sm:right-auto sm:left-10 text-gray-50 dark:text-gray-800/50 pointer-events-none opacity-60">
           <Moon size={160} className="rotate-12" />
        </div>
      </div>

      {/* 2. Active Period / Progress Card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col justify-center relative overflow-hidden h-full min-h-[160px] hover:shadow-md transition-shadow">
         <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-400 to-indigo-600"></div>
         
         {currentStatus.status === 'ACTIVE' && currentStatus.period ? (
           <div className="w-full">
              <div className="flex justify-between items-center mb-6">
                 <div className="flex items-center gap-4">
                    <span className="bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 p-4 rounded-2xl shadow-sm">
                      <School size={28} />
                    </span>
                    <div>
                      <h4 className="font-bold text-2xl text-gray-900 dark:text-white leading-none mb-2">
                        {currentStatus.period.name}
                      </h4>
                      <span className="text-xs text-gray-500 dark:text-gray-400 font-mono bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full font-bold">
                        {currentStatus.period.startTime} - {currentStatus.period.endTime}
                      </span>
                    </div>
                 </div>
                 <div className="text-right">
                    <span className="block text-4xl font-bold text-primary-600 dark:text-primary-400 font-mono">
                      {Math.floor(currentStatus.progress)}%
                    </span>
                 </div>
              </div>

              {/* Progress Bar */}
              <div className="relative h-4 w-full bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden shadow-inner ring-1 ring-gray-200 dark:ring-gray-600">
                 <div 
                   className="absolute top-0 right-0 h-full bg-gradient-to-l from-primary-500 to-primary-600 transition-all duration-1000 ease-linear rounded-full shadow-lg relative"
                   style={{ width: `${currentStatus.progress}%` }}
                 >
                   <div className="absolute inset-0 bg-white/30 w-full h-full animate-[shimmer_2s_infinite]"></div>
                 </div>
              </div>
              <div className="mt-4 text-xs font-bold text-gray-500 dark:text-gray-400 flex justify-between px-1">
                 <span>مضى: {Math.floor((currentStatus.progress / 100) * (parseInt(currentStatus.period.endTime) - parseInt(currentStatus.period.startTime)))} دقيقة</span> 
                 <span className="text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-900/20 px-2 py-0.5 rounded">متبقي {currentStatus.remainingMinutes} دقيقة</span>
              </div>
           </div>
         ) : currentStatus.status === 'BREAK' ? (
            <div className="flex flex-col items-center justify-center text-center h-full">
               <div className="bg-amber-100 dark:bg-amber-900/30 p-5 rounded-full text-amber-600 dark:text-amber-400 mb-4 animate-bounce shadow-sm">
                  <Coffee size={40} />
               </div>
               <h4 className="font-bold text-2xl text-gray-800 dark:text-white mb-2">وقت الفسحة</h4>
               <p className="text-sm text-gray-500 font-medium bg-gray-100 dark:bg-gray-700/50 px-4 py-1 rounded-full">استعد للحصة القادمة</p>
            </div>
         ) : currentStatus.status === 'AFTER_SCHOOL' ? (
            <div className="flex flex-col items-center justify-center text-center opacity-75 h-full">
               <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-full text-gray-400 mb-3">
                 <School size={32} />
               </div>
               <h4 className="font-bold text-xl text-gray-800 dark:text-white mb-1">انتهى اليوم الدراسي</h4>
               <p className="text-sm text-gray-500">نراك غداً على خير!</p>
            </div>
         ) : (
            <div className="flex flex-col items-center justify-center text-center h-full">
               <h4 className="font-bold text-xl text-gray-800 dark:text-white mb-2">لم يبدأ اليوم الدراسي بعد</h4>
               <p className="text-sm text-primary-600 dark:text-primary-400 font-mono bg-primary-50 dark:bg-primary-900/20 px-4 py-1 rounded-full font-bold">
                 يبدأ الساعة {currentStatus.next}
               </p>
            </div>
         )}
      </div>

    </div>
  );
};