
import React, { useState, useEffect, useRef } from 'react';
import { Teacher, CredentialLog, Permission } from '../types';
import { authService } from '../services/authService';
import { 
  Shield, Key, RefreshCw, Printer, UserCog, Check, Copy, History, 
  Phone, MessageCircle, Users, ShieldCheck, CheckSquare, Square, Eye, Edit
} from 'lucide-react';
import QRCode from 'qrcode';

interface UserManagementProps {
  teachers: Teacher[];
  onUpdateTeachers: (t: Teacher[]) => void;
}

const AVAILABLE_PERMISSIONS: { id: Permission, label: string, desc: string }[] = [
  { id: 'MANAGE_SETTINGS', label: 'إدارة الإعدادات', desc: 'التحكم في إعدادات النظام والتوقيت' },
  { id: 'MANAGE_USERS', label: 'إدارة المستخدمين', desc: 'إضافة وحذف المعلمين وتعديل الصلاحيات' },
  { id: 'MANAGE_ASSIGNMENTS', label: 'إدارة الإسناد', desc: 'توزيع الحصص على المعلمين' },
  { id: 'MANAGE_SUBSTITUTIONS', label: 'إدارة الاحتياطي', desc: 'توزيع حصص الانتظار والغياب' },
  { id: 'VIEW_ALL_SCHEDULES', label: 'رؤية جميع الجداول', desc: 'الاطلاع على الجدول العام وجداول الزملاء' },
  { id: 'EDIT_SCHEDULE', label: 'تعديل الجدول', desc: 'صلاحية الدخول للمحرر والتعديل اليدوي' },
  { id: 'SEND_BROADCAST', label: 'إرسال تعاميم', desc: 'إرسال رسائل جماعية للكل' },
];

export const UserManagement: React.FC<UserManagementProps> = ({ teachers, onUpdateTeachers }) => {
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [teacherLogs, setTeacherLogs] = useState<CredentialLog[]>([]);
  
  // Single Teacher Action State
  const [tempUsername, setTempUsername] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [showCard, setShowCard] = useState(false);

  // Permission State
  const [userPermissions, setUserPermissions] = useState<Permission[]>([]);

  // Bulk Action State
  const [isBulkPrintMode, setIsBulkPrintMode] = useState(false);
  const [bulkQrCodes, setBulkQrCodes] = useState<Record<string, string>>({});
  
  // Fetch logs & permissions when teacher selected
  useEffect(() => {
    if (selectedTeacher) {
      const logs = authService.getCredentialLogs(selectedTeacher.id);
      setTeacherLogs(logs);
      
      if (logs.length > 0 && !showCard) {
        setTempUsername(selectedTeacher.email); 
      }
      
      // Load current permissions or defaults
      if (selectedTeacher.permissions) {
        setUserPermissions(selectedTeacher.permissions);
      } else {
        // Fallback defaults
        setUserPermissions(['VIEW_ASSIGNMENTS']);
      }
    }
  }, [selectedTeacher]);

  // Generate Single QR
  useEffect(() => {
    if (showCard && tempUsername && tempPassword) {
      generateQr(tempUsername, tempPassword).then(url => setQrCodeUrl(url));
    }
  }, [showCard, tempUsername, tempPassword]);

  // Bulk QR Generation
  useEffect(() => {
    if (isBulkPrintMode) {
      const generateAll = async () => {
        const codes: Record<string, string> = {};
        for (const t of teachers) {
           if (t.password && t.email) {
             codes[t.id] = await generateQr(t.email, t.password);
           }
        }
        setBulkQrCodes(codes);
      };
      generateAll();
    }
  }, [isBulkPrintMode, teachers]);

  const generateQr = async (u: string, p: string) => {
    const qrData = JSON.stringify({ email: u, password: p });
    return await QRCode.toDataURL(qrData, { width: 200, margin: 2 });
  };

  const handleSelectTeacher = (t: Teacher) => {
    setSelectedTeacher(t);
    setTempUsername(t.email);
    setTempPassword(''); 
    setShowCard(false);
    setIsBulkPrintMode(false);
  };

  const generateSingleCredentials = () => {
    if (!selectedTeacher) return;
    const { user, pass } = createRandomCredentials(selectedTeacher.name);
    setTempUsername(user);
    setTempPassword(pass);
  };

  const createRandomCredentials = (name: string) => {
    const cleanName = name.split(' ')[0].replace(/[^a-zA-Z0-9]/g, '');
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const user = `user_${cleanName}${randomNum}`;
    const pass = Math.random().toString(36).slice(-6); // 6 chars
    return { user, pass };
  };

  const generateAllCredentials = () => {
    if (!window.confirm('هل أنت متأكد من توليد بيانات دخول جديدة لجميع المعلمين؟ سيتم حفظ البيانات القديمة في السجل.')) return;

    teachers.forEach(t => {
       const { user, pass } = createRandomCredentials(t.name);
       authService.updateCredentials(t.id, user, pass, "توليد تلقائي جماعي");
    });

    onUpdateTeachers(authService.getAllTeachers());
    alert('تم تحديث بيانات جميع المعلمين بنجاح.');
  };

  const saveCredentials = () => {
    if (!selectedTeacher || !tempUsername || !tempPassword) return;
    try {
      authService.updateCredentials(selectedTeacher.id, tempUsername, tempPassword, "تحديث فردي");
      
      const updatedList = authService.getAllTeachers();
      onUpdateTeachers(updatedList);
      
      const updatedT = updatedList.find(t => t.id === selectedTeacher.id);
      if(updatedT) setSelectedTeacher(updatedT);
      
      setTeacherLogs(authService.getCredentialLogs(selectedTeacher.id));
      setShowCard(true);

    } catch (e: any) {
      alert(e.message);
    }
  };

  const sendWhatsApp = (t: Teacher, username?: string, password?: string) => {
    if (!t.phone) {
      alert('يرجى إضافة رقم هاتف للمعلم في الملف الشخصي أولاً.');
      return;
    }
    const u = username || t.email;
    const p = password || t.password || '***'; 
    const message = `مرحباً أستاذ ${t.name}،\n\nتم تحديث بيانات الدخول الخاصة بك:\nاسم المستخدم: ${u}\nكلمة المرور: ${p}\n\nرابط النظام: ${window.location.origin}`;
    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${t.phone}?text=${encoded}`, '_blank');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  // --- Permission Handlers ---

  const togglePermission = (perm: Permission) => {
    setUserPermissions(prev => 
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
    );
  };

  const savePermissions = () => {
    if (!selectedTeacher) return;
    const updatedTeacher = { ...selectedTeacher, permissions: userPermissions };
    
    // Save to service
    authService.updateUser(updatedTeacher);
    
    // Update local list
    const updatedList = teachers.map(t => t.id === updatedTeacher.id ? updatedTeacher : t);
    onUpdateTeachers(updatedList);
    setSelectedTeacher(updatedTeacher);
    
    alert('تم تحديث الصلاحيات بنجاح');
  };

  const applyRolePreset = (role: 'SUPERVISOR' | 'TEACHER') => {
    if (role === 'SUPERVISOR') {
      // Grant supervisor rights: Manage Subs, View All Schedules, View Assignments
      const supervisorPerms: Permission[] = ['MANAGE_SUBSTITUTIONS', 'VIEW_ALL_SCHEDULES', 'VIEW_ASSIGNMENTS'];
      // Merge with existing unique
      const merged = Array.from(new Set([...userPermissions, ...supervisorPerms]));
      setUserPermissions(merged);
    } else {
       // Reset to basic teacher
       setUserPermissions(['VIEW_ASSIGNMENTS']);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Actions */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 print:hidden">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
           <div className="flex items-center gap-3">
             <div className="bg-indigo-100 dark:bg-indigo-900/30 p-2 rounded-lg text-indigo-600 dark:text-indigo-400">
               <UserCog size={24} />
             </div>
             <div>
               <h2 className="text-xl font-bold text-gray-900 dark:text-white">إدارة المستخدمين والصلاحيات</h2>
               <p className="text-gray-500 dark:text-gray-400 text-sm">توليد الحسابات وتوزيع الأدوار</p>
             </div>
           </div>

           <div className="flex gap-2">
             <button 
                onClick={generateAllCredentials}
                className="bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 border border-red-200 dark:border-red-800 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2"
             >
                <RefreshCw size={16} /> توليد للجميع
             </button>
             <button 
                onClick={() => { setIsBulkPrintMode(!isBulkPrintMode); setSelectedTeacher(null); }}
                className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 border transition-all ${isBulkPrintMode ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600'}`}
             >
                <Printer size={16} /> {isBulkPrintMode ? 'إلغاء الطباعة' : 'طباعة البطاقات'}
             </button>
           </div>
        </div>
      </div>

      {isBulkPrintMode ? (
        <div className="animate-fadeIn">
           <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 rounded-lg mb-6 flex justify-between items-center print:hidden">
             <div className="text-blue-800 dark:text-blue-300 text-sm font-bold flex items-center gap-2">
               <Printer size={18} />
               وضع الطباعة الجماعية: يتم عرض جميع المعلمين في شبكة جاهزة للطباعة.
             </div>
             <button onClick={() => window.print()} className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors">
               طباعة الآن
             </button>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 print:grid-cols-2 print:gap-4">
              {teachers.map(t => (
                <div key={t.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 dark:bg-white dark:text-black dark:border-gray-300 page-break-inside-avoid break-inside-avoid print:shadow-none print:border-2 print:border-black">
                   <div className="flex items-center gap-3 mb-4 border-b pb-3">
                      <div className="w-12 h-12 bg-gray-100 rounded-full overflow-hidden shrink-0">
                         <img src={t.avatar} className="w-full h-full object-cover" alt="" />
                      </div>
                      <div>
                         <h3 className="font-bold text-lg text-black">{t.name}</h3>
                         <p className="text-xs text-gray-600">{t.subject}</p>
                      </div>
                   </div>
                   
                   <div className="space-y-2 text-sm mb-4">
                      <div className="flex justify-between">
                         <span className="text-gray-500 font-bold">المستخدم:</span>
                         <span className="font-mono font-bold">{t.email}</span>
                      </div>
                      <div className="flex justify-between">
                         <span className="text-gray-500 font-bold">كلمة المرور:</span>
                         <span className="font-mono font-bold">{t.password}</span>
                      </div>
                   </div>
                   
                   <div className="flex justify-center">
                      {bulkQrCodes[t.id] ? (
                        <img src={bulkQrCodes[t.id]} className="w-28 h-28" alt="QR" />
                      ) : (
                        <div className="w-28 h-28 bg-gray-100 animate-pulse rounded"></div>
                      )}
                   </div>
                   <p className="text-[10px] text-center text-gray-400 mt-2">نظام المجدول الذكي</p>
                </div>
              ))}
           </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 print:hidden">
          {/* Teachers List */}
          <div className="md:col-span-4 lg:col-span-3 border-l border-gray-100 dark:border-gray-700 pl-4">
            <h3 className="font-bold text-sm text-gray-700 dark:text-gray-300 mb-4">اختر المستخدم</h3>
            <div className="space-y-2 max-h-[600px] overflow-y-auto custom-scrollbar">
              {teachers.map(t => (
                <button
                  key={t.id}
                  onClick={() => handleSelectTeacher(t)}
                  className={`w-full text-right p-3 rounded-lg border transition-all flex items-center gap-3 ${
                    selectedTeacher?.id === t.id 
                    ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-700 ring-1 ring-indigo-500' 
                    : 'bg-white border-gray-200 dark:bg-gray-700 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'
                  }`}
                >
                  <div className="relative">
                    <img src={t.avatar} alt="" className="w-10 h-10 rounded-full" />
                    {(t.permissions?.includes('MANAGE_SUBSTITUTIONS') || t.permissions?.includes('MANAGE_SETTINGS')) && (
                      <div className="absolute -top-1 -right-1 bg-amber-500 rounded-full p-0.5 border-2 border-white dark:border-gray-800">
                         <Shield size={10} className="text-white" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm text-gray-900 dark:text-white truncate">{t.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate flex gap-1">
                       {t.email}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Action Area */}
          <div className="md:col-span-8 lg:col-span-9">
            {!selectedTeacher ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl min-h-[400px]">
                <Key size={48} className="mb-4 opacity-20" />
                <p>اختر معلماً للبدء في إدارة بيانات دخوله وصلاحياته</p>
              </div>
            ) : (
              <div className="space-y-6 animate-fadeIn">
                 {/* 1. Profile Summary */}
                 <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex gap-4">
                         <img src={selectedTeacher.avatar} className="w-16 h-16 rounded-full border-4 border-gray-50 dark:border-gray-700" alt="" />
                         <div>
                           <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                             {selectedTeacher.name}
                             {(userPermissions.includes('MANAGE_SUBSTITUTIONS')) && (
                               <span className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded border border-amber-200">مشرف</span>
                             )}
                           </h2>
                           <p className="text-sm text-gray-500 dark:text-gray-400">{selectedTeacher.subject} • {selectedTeacher.status}</p>
                           {selectedTeacher.phone && (
                              <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 flex items-center gap-1">
                                <Phone size={12} /> {selectedTeacher.phone}
                              </p>
                           )}
                         </div>
                      </div>
                      
                      <div className="flex gap-2">
                         <button 
                           onClick={() => sendWhatsApp(selectedTeacher)}
                           className="bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 border border-green-200 dark:border-green-800 px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"
                         >
                           <MessageCircle size={18} /> واتساب
                         </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      
                      {/* Left: Credentials */}
                      <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                         <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2 text-sm">
                           <Key size={16} /> تحديث بيانات الدخول
                         </h3>
                         
                         <div className="space-y-3 mb-4">
                            <div>
                               <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 block">اسم المستخدم</label>
                               <div className="flex gap-2">
                                 <input 
                                   type="text" 
                                   value={tempUsername}
                                   onChange={(e) => setTempUsername(e.target.value)}
                                   className="flex-1 p-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 dark:text-white"
                                 />
                                 <button onClick={generateSingleCredentials} className="bg-indigo-600 text-white p-2 rounded hover:bg-indigo-700" title="توليد تلقائي">
                                   <RefreshCw size={16} />
                                 </button>
                               </div>
                            </div>
                            <div>
                               <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 block">كلمة المرور</label>
                               <input 
                                 type="text" 
                                 value={tempPassword}
                                 onChange={(e) => setTempPassword(e.target.value)}
                                 placeholder="******"
                                 className="w-full p-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 dark:text-white font-mono"
                               />
                            </div>
                         </div>
                         
                         <div className="flex justify-end">
                            <button 
                              onClick={saveCredentials}
                              disabled={!tempUsername || !tempPassword}
                              className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm font-bold shadow-sm"
                            >
                              <Check size={16} /> حفظ وتحديث
                            </button>
                         </div>
                      </div>

                      {/* Right: Permissions */}
                      <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                         <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2 text-sm">
                              <ShieldCheck size={16} /> الصلاحيات والأدوار
                            </h3>
                            <button 
                              onClick={savePermissions}
                              className="text-xs bg-indigo-600 text-white px-3 py-1 rounded hover:bg-indigo-700"
                            >
                              حفظ الصلاحيات
                            </button>
                         </div>

                         {/* Quick Presets */}
                         <div className="flex gap-2 mb-4">
                            <button 
                              onClick={() => applyRolePreset('TEACHER')}
                              className="flex-1 text-xs border border-gray-300 dark:border-gray-500 rounded p-1 hover:bg-white dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300"
                            >
                              معلم عادي
                            </button>
                            <button 
                              onClick={() => applyRolePreset('SUPERVISOR')}
                              className="flex-1 text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded p-1 hover:bg-amber-100 dark:hover:bg-amber-900/40 font-bold"
                            >
                              منح صلاحيات مشرف
                            </button>
                         </div>
                         
                         <div className="space-y-2 max-h-[180px] overflow-y-auto custom-scrollbar pr-1">
                            {AVAILABLE_PERMISSIONS.map(perm => (
                              <label key={perm.id} className="flex items-start gap-2 cursor-pointer group p-1.5 hover:bg-gray-100 dark:hover:bg-gray-600/50 rounded transition-colors">
                                <div className="relative flex items-center mt-0.5">
                                  <input 
                                    type="checkbox" 
                                    className="peer sr-only"
                                    checked={userPermissions.includes(perm.id)}
                                    onChange={() => togglePermission(perm.id)}
                                  />
                                  <div className="w-4 h-4 border-2 border-gray-400 rounded peer-checked:bg-indigo-600 peer-checked:border-indigo-600 transition-colors"></div>
                                  <Check size={12} className="text-white absolute top-0.5 left-0.5 opacity-0 peer-checked:opacity-100 pointer-events-none" />
                                </div>
                                <div className="flex-1">
                                  <div className="text-xs font-bold text-gray-700 dark:text-gray-200">{perm.label}</div>
                                  <div className="text-[10px] text-gray-500 dark:text-gray-400">{perm.desc}</div>
                                </div>
                              </label>
                            ))}
                         </div>
                      </div>

                    </div>

                    {showCard && (
                       <div className="flex flex-col md:flex-row gap-6 items-start border-t pt-6 mt-6 border-gray-100 dark:border-gray-700 animate-fadeIn">
                          {/* Card Preview */}
                          <div className="bg-white text-black p-5 rounded-xl shadow-lg border border-gray-300 w-full md:w-80 relative overflow-hidden">
                             <div className="absolute top-0 left-0 w-full h-1.5 bg-indigo-600"></div>
                             <div className="text-center mb-4 mt-2">
                                <h3 className="font-bold text-lg">بطاقة دخول</h3>
                                <p className="text-[10px] text-gray-500">Smart Scheduler System</p>
                             </div>
                             
                             <div className="flex items-center gap-3 mb-4 bg-gray-50 p-2 rounded-lg border border-gray-100">
                                <img src={selectedTeacher.avatar} className="w-10 h-10 rounded-full" alt="" />
                                <div>
                                   <div className="font-bold text-sm">{selectedTeacher.name}</div>
                                   <div className="text-xs text-gray-500">{selectedTeacher.subject}</div>
                                </div>
                             </div>

                             <div className="bg-gray-50 p-3 rounded mb-4 font-mono text-sm space-y-1">
                                <div className="flex justify-between"><span>User:</span> <span className="font-bold">{tempUsername}</span></div>
                                <div className="flex justify-between"><span>Pass:</span> <span className="font-bold">{tempPassword}</span></div>
                             </div>

                             <div className="flex justify-center mb-2">
                                {qrCodeUrl && <img src={qrCodeUrl} alt="QR" className="w-28 h-28 mix-blend-multiply" />}
                             </div>
                          </div>

                          {/* Print & Share Actions for Card */}
                          <div className="flex-1 space-y-3 pt-4">
                             <button onClick={() => window.print()} className="w-full bg-gray-900 text-white py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-gray-800">
                               <Printer size={16} /> طباعة البطاقة
                             </button>
                             <button onClick={() => sendWhatsApp(selectedTeacher, tempUsername, tempPassword)} className="w-full bg-green-500 text-white py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-green-600">
                               <MessageCircle size={16} /> إرسال البطاقة واتساب
                             </button>
                          </div>
                       </div>
                    )}
                 </div>

                 {/* 2. History Log */}
                 <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                    <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2 text-sm">
                      <History size={16} /> سجل بيانات الدخول السابقة
                    </h3>
                    
                    <div className="overflow-x-auto">
                       <table className="min-w-full text-sm">
                          <thead>
                             <tr className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300">
                               <th className="p-3 text-right">التاريخ</th>
                               <th className="p-3 text-right">المستخدم</th>
                               <th className="p-3 text-right">كلمة المرور</th>
                               <th className="p-3 text-right">ملاحظات</th>
                               <th className="p-3 text-center">إجراء</th>
                             </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                             {teacherLogs.length === 0 ? (
                               <tr><td colSpan={5} className="p-4 text-center text-gray-400">لا يوجد سجلات سابقة</td></tr>
                             ) : teacherLogs.map(log => (
                               <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                  <td className="p-3 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                    {new Date(log.generatedAt).toLocaleDateString('ar-EG')}
                                    <span className="text-xs block">{new Date(log.generatedAt).toLocaleTimeString('ar-EG')}</span>
                                  </td>
                                  <td className="p-3 font-mono text-gray-700 dark:text-gray-300">{log.username}</td>
                                  <td className="p-3 font-mono text-gray-700 dark:text-gray-300">{log.password}</td>
                                  <td className="p-3 text-xs text-gray-500 dark:text-gray-400">{log.note}</td>
                                  <td className="p-3 text-center">
                                     <div className="flex items-center justify-center gap-2">
                                        <button 
                                          onClick={() => copyToClipboard(`User: ${log.username}\nPass: ${log.password}`)}
                                          className="p-1.5 text-gray-400 hover:text-indigo-600 rounded bg-gray-100 dark:bg-gray-700 hover:bg-indigo-50"
                                          title="نسخ"
                                        >
                                           <Copy size={14} />
                                        </button>
                                        <button 
                                          onClick={() => sendWhatsApp(selectedTeacher, log.username, log.password)}
                                          className="p-1.5 text-gray-400 hover:text-green-600 rounded bg-gray-100 dark:bg-gray-700 hover:bg-green-50"
                                          title="إعادة إرسال واتساب"
                                        >
                                           <MessageCircle size={14} />
                                        </button>
                                     </div>
                                  </td>
                               </tr>
                             ))}
                          </tbody>
                       </table>
                    </div>
                 </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
