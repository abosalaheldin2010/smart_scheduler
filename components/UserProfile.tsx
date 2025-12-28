
import React, { useState, useEffect } from 'react';
import { Teacher, NotificationPreferences } from '../types';
import { UserCircle, Save, Mail, Phone, Award, FileText, Bell, Calendar, Briefcase, Info } from 'lucide-react';

interface UserProfileProps {
  teacher: Teacher;
  onUpdate: (updatedTeacher: Teacher) => void;
}

export const UserProfile: React.FC<UserProfileProps> = ({ teacher, onUpdate }) => {
  const [formData, setFormData] = useState({
    email: teacher.email || '',
    phone: teacher.phone || '',
    qualification: teacher.qualification || '',
    bio: teacher.bio || ''
  });

  const [preferences, setPreferences] = useState<NotificationPreferences>({
    scheduleUpdates: teacher.notificationPreferences?.scheduleUpdates ?? true,
    assignmentChanges: teacher.notificationPreferences?.assignmentChanges ?? true,
    systemUpdates: teacher.notificationPreferences?.systemUpdates ?? true
  });

  // Reset form when teacher changes
  useEffect(() => {
    setFormData({
      email: teacher.email || '',
      phone: teacher.phone || '',
      qualification: teacher.qualification || '',
      bio: teacher.bio || ''
    });
    setPreferences({
      scheduleUpdates: teacher.notificationPreferences?.scheduleUpdates ?? true,
      assignmentChanges: teacher.notificationPreferences?.assignmentChanges ?? true,
      systemUpdates: teacher.notificationPreferences?.systemUpdates ?? true
    });
  }, [teacher]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePrefChange = (key: keyof NotificationPreferences) => {
    setPreferences(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = () => {
    onUpdate({
      ...teacher,
      ...formData,
      notificationPreferences: preferences
    });
    alert('تم حفظ البيانات وتحديث التفضيلات بنجاح');
  };

  return (
    <div className="max-w-3xl mx-auto animate-fadeIn">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 mb-6">
        <div className="flex items-center gap-6 mb-8">
          <div className="relative shrink-0">
            <img src={teacher.avatar} alt={teacher.name} className="w-24 h-24 rounded-full border-4 border-gray-50 dark:border-gray-700 shadow-md object-cover" />
            <div className="absolute bottom-0 right-0 bg-primary-500 text-white p-1.5 rounded-full border-4 border-white dark:border-gray-800">
              <UserCircle size={20} />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{teacher.name}</h2>
            <div className="flex flex-wrap items-center gap-2 text-gray-500 dark:text-gray-400 text-sm">
              <span className="bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 px-2 py-0.5 rounded font-medium">{teacher.subject}</span>
              <span>•</span>
              <span>{teacher.status === 'ORIGINAL' ? 'معلم أساسي' : teacher.status === 'SECONDED' ? 'منتدب' : 'متعاقد/أجر'}</span>
              <span>•</span>
              <span>النصاب: {teacher.officialQuota} حصة</span>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          {/* Contact Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white border-b border-gray-100 dark:border-gray-700 pb-2">المعلومات الشخصية</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                  <Mail size={16} className="text-gray-400" />
                  البريد الإلكتروني
                </label>
                <input 
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="example@school.com"
                />
              </div>
              
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                  <Phone size={16} className="text-gray-400" />
                  رقم الهاتف
                </label>
                <input 
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="05xxxxxxxx"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                <Award size={16} className="text-gray-400" />
                المؤهل العلمي والدرجة
              </label>
              <input 
                type="text"
                name="qualification"
                value={formData.qualification}
                onChange={handleChange}
                placeholder="مثال: بكالوريوس علوم وتربية + ماجستير..."
                className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                <FileText size={16} className="text-gray-400" />
                نبذة مختصرة / ملاحظات
              </label>
              <textarea 
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={4}
                placeholder="اكتب نبذة عن الخبرات أو ملاحظات إضافية..."
                className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              ></textarea>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="space-y-4">
             <h3 className="text-lg font-bold text-gray-800 dark:text-white border-b border-gray-100 dark:border-gray-700 pb-2 flex items-center gap-2">
               <Bell size={20} className="text-gray-500 dark:text-gray-400" />
               تفضيلات الإشعارات
             </h3>
             <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-lg space-y-3">
               <label className="flex items-center justify-between cursor-pointer p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 dark:bg-blue-900/40 p-2 rounded text-blue-600 dark:text-blue-400">
                      <Calendar size={18} />
                    </div>
                    <div>
                      <span className="font-bold text-gray-800 dark:text-gray-200 block text-sm group-hover:text-primary-600 transition-colors">تحديثات الجدول الدراسي</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">استلام إشعارات عند تعديل الجدول أو توليده تلقائياً</span>
                    </div>
                  </div>
                  <div className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={preferences.scheduleUpdates} onChange={() => handlePrefChange('scheduleUpdates')} />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-500 peer-checked:bg-primary-600"></div>
                  </div>
               </label>

               <label className="flex items-center justify-between cursor-pointer p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="bg-amber-100 dark:bg-amber-900/40 p-2 rounded text-amber-600 dark:text-amber-400">
                      <Briefcase size={18} />
                    </div>
                    <div>
                      <span className="font-bold text-gray-800 dark:text-gray-200 block text-sm group-hover:text-primary-600 transition-colors">تغييرات الإسناد والنصاب</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">استلام إشعارات عند إضافة أو حذف حصص من نصابك</span>
                    </div>
                  </div>
                  <div className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={preferences.assignmentChanges} onChange={() => handlePrefChange('assignmentChanges')} />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-500 peer-checked:bg-primary-600"></div>
                  </div>
               </label>

               <label className="flex items-center justify-between cursor-pointer p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="bg-purple-100 dark:bg-purple-900/40 p-2 rounded text-purple-600 dark:text-purple-400">
                      <Info size={18} />
                    </div>
                    <div>
                      <span className="font-bold text-gray-800 dark:text-gray-200 block text-sm group-hover:text-primary-600 transition-colors">إعلانات النظام</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">استلام إشعارات عامة وتنبيهات من إدارة النظام</span>
                    </div>
                  </div>
                  <div className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={preferences.systemUpdates} onChange={() => handlePrefChange('systemUpdates')} />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-500 peer-checked:bg-primary-600"></div>
                  </div>
               </label>
             </div>
          </div>

          <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-end">
            <button 
              onClick={handleSave}
              className="bg-primary-600 text-white px-8 py-2.5 rounded-lg hover:bg-primary-700 shadow-sm flex items-center gap-2 transition-colors font-bold"
            >
              <Save size={18} />
              حفظ التعديلات
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
