
import React from 'react';
import { ScheduleHistory } from '../types';
import { Clock, RotateCcw, User, CheckCircle2 } from 'lucide-react';

interface HistoryViewerProps {
  history: ScheduleHistory[];
  onRestore: (historyItem: ScheduleHistory) => void;
}

export const HistoryViewer: React.FC<HistoryViewerProps> = ({ history, onRestore }) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 h-full flex flex-col">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
        <Clock className="w-5 h-5 text-primary-600 dark:text-primary-400" />
        سجل التعديلات والإصدارات
      </h3>

      <div className="space-y-6 relative before:absolute before:inset-y-0 before:right-2.5 before:w-0.5 before:bg-gray-100 dark:before:bg-gray-700 overflow-y-auto pr-2 custom-scrollbar">
        {history.length === 0 && (
          <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">
            لا يوجد سجل تعديلات سابق لهذا المعلم.
          </div>
        )}
        
        {history.map((item, index) => (
          <div key={item.id} className="relative mr-6">
            <div className={`absolute top-1.5 -right-[29px] w-5 h-5 rounded-full border-4 border-white dark:border-gray-800 shadow-sm ${index === 0 ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
            
            <div className={`rounded-lg p-4 border transition-all ${index === 0 ? 'bg-green-50 border-green-200 dark:bg-green-900/10 dark:border-green-800/50' : 'bg-white dark:bg-gray-700/50 border-gray-100 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-500'}`}>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="text-xs font-semibold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 px-2 py-0.5 rounded-full ml-2">
                    {new Date(item.timestamp).toLocaleDateString('ar-EG')}
                  </span>
                  <span className="text-xs text-gray-400">
                    {new Date(item.timestamp).toLocaleTimeString('ar-EG', {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
                {index !== 0 && (
                  <button 
                    onClick={() => onRestore(item)}
                    className="text-xs flex items-center gap-1 text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400 bg-white dark:bg-gray-800 px-2 py-1 rounded border border-gray-200 dark:border-gray-600 hover:border-primary-200 shadow-sm transition-colors"
                    title="استعادة هذه النسخة"
                  >
                    <RotateCcw size={12} />
                    استعادة
                  </button>
                )}
                {index === 0 && (
                  <span className="text-xs flex items-center gap-1 text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded font-bold">
                    <CheckCircle2 size={12} />
                    الحالية
                  </span>
                )}
              </div>
              
              <p className="text-sm text-gray-800 dark:text-gray-200 font-medium mb-2">
                {item.adminNote || 'تحديث الجدول الدراسي'}
              </p>
              
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-600/50">
                <span className="flex items-center gap-1" title="عدد الحصص في هذه النسخة">
                   <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                   الحصص: {item.scheduleSnapshot.length}
                </span>
                <span className="flex items-center gap-1" title="قام بالتعديل">
                  <User size={12} />
                   {item.madeBy || 'النظام'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
