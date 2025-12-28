
import React, { useState, useEffect } from 'react';
import { SchoolClass, Subject, ScheduleItem } from '../types';
import { X, Save } from 'lucide-react';

interface EditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { subject: string; className: string; room: string; periodSpan: number }) => void;
  onDelete: () => void;
  initialData?: ScheduleItem;
  classes: SchoolClass[];
  subjects: Subject[];
  title: string;
}

export const EditModal: React.FC<EditModalProps> = ({
  isOpen, onClose, onSave, onDelete, initialData, classes, subjects, title
}) => {
  const [subject, setSubject] = useState('');
  const [className, setClassName] = useState('');
  const [room, setRoom] = useState('');
  const [periodSpan, setPeriodSpan] = useState(1);

  useEffect(() => {
    if (isOpen) {
      setSubject(initialData?.subject || (subjects.length > 0 ? subjects[0].name : ''));
      setClassName(initialData?.className || (classes.length > 0 ? classes[0].name : ''));
      setRoom(initialData?.room || '');
      setPeriodSpan(initialData?.periodSpan || 1);
    }
  }, [isOpen, initialData, classes, subjects]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 md:p-6 relative">
        <button onClick={onClose} className="absolute top-4 left-4 text-gray-400 hover:text-gray-600 bg-gray-50 rounded-full p-1">
          <X size={20} />
        </button>
        
        <h3 className="text-lg font-bold text-gray-900 mb-6 border-b pb-2 px-1">{title}</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">المادة الدراسية</label>
            <select 
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">اختر المادة...</option>
              {subjects.map(s => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">الفصل الدراسي</label>
            <select 
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">اختر الفصل...</option>
              {classes.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
             <label className="block text-sm font-medium text-gray-700 mb-1">نوع الحصة</label>
             <div className="flex gap-4">
               <label className="flex items-center gap-2 cursor-pointer">
                 <input 
                    type="radio" 
                    name="span" 
                    checked={periodSpan === 1} 
                    onChange={() => setPeriodSpan(1)}
                    className="text-primary-600 focus:ring-primary-500"
                 />
                 <span className="text-sm">حصة مفردة</span>
               </label>
               <label className="flex items-center gap-2 cursor-pointer">
                 <input 
                    type="radio" 
                    name="span" 
                    checked={periodSpan === 2} 
                    onChange={() => setPeriodSpan(2)}
                    className="text-primary-600 focus:ring-primary-500"
                 />
                 <span className="text-sm font-semibold text-purple-700">حصة مزدوجة</span>
               </label>
             </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">القاعة / المعمل (اختياري)</label>
            <input 
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="مثال: معمل العلوم"
              className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
        </div>

        <div className="mt-8 flex gap-3">
          <button 
            onClick={() => onSave({ subject, className, room, periodSpan })}
            className="flex-1 bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition-colors flex justify-center items-center gap-2"
          >
            <Save size={18} />
            حفظ التغييرات
          </button>
          {initialData && (
            <button 
              onClick={onDelete}
              className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors border border-red-100"
            >
              حذف
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
