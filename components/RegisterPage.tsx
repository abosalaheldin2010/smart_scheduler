
import React, { useState } from 'react';
import { UserPlus, User, Mail, Lock, Book, Briefcase } from 'lucide-react';
import { authService } from '../services/authService';
import { UserRole, TeacherStatus } from '../types';

interface RegisterPageProps {
  onRegisterSuccess: (user: any) => void;
  onNavigateToLogin: () => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onRegisterSuccess, onNavigateToLogin }) => {
  const [role, setRole] = useState<UserRole>(UserRole.TEACHER);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [subject, setSubject] = useState('');
  const [status, setStatus] = useState<TeacherStatus>('ORIGINAL');
  
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (role === UserRole.TEACHER && !subject) {
      setError('يرجى تحديد مادة التخصص للمعلم');
      setIsLoading(false);
      return;
    }

    try {
      setTimeout(() => {
        try {
          const userData = {
            name,
            email,
            password,
            role,
            subject: role === UserRole.TEACHER ? subject : undefined,
            status: role === UserRole.TEACHER ? status : undefined,
          };
          
          const newUser = authService.register(userData);
          onRegisterSuccess(newUser);
        } catch (err: any) {
          setError(err.message);
          setIsLoading(false);
        }
      }, 800);
    } catch (err) {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4 transition-colors duration-200" dir="rtl">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col transition-colors duration-200">
        <div className="bg-primary-600 p-6 text-center">
           <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
             <UserPlus className="text-white w-7 h-7" />
           </div>
           <h1 className="text-xl font-bold text-white">إنشاء حساب جديد</h1>
        </div>

        <div className="p-8 overflow-y-auto max-h-[80vh]">
          <form onSubmit={handleSubmit} className="space-y-4">
             {error && (
               <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm text-center border border-red-100 dark:border-red-800">
                 {error}
               </div>
             )}

             <div className="grid grid-cols-2 gap-3 mb-4">
               <button
                 type="button"
                 onClick={() => setRole(UserRole.TEACHER)}
                 className={`p-3 rounded-lg border text-center transition-all ${role === UserRole.TEACHER ? 'bg-primary-50 dark:bg-primary-900/30 border-primary-500 text-primary-700 dark:text-primary-400 font-bold' : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
               >
                 معلم
               </button>
               <button
                 type="button"
                 onClick={() => setRole(UserRole.ADMIN)}
                 className={`p-3 rounded-lg border text-center transition-all ${role === UserRole.ADMIN ? 'bg-primary-50 dark:bg-primary-900/30 border-primary-500 text-primary-700 dark:text-primary-400 font-bold' : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
               >
                 مدير / مشرف
               </button>
             </div>

             <div className="space-y-1">
               <label className="text-xs font-medium text-gray-700 dark:text-gray-300">الاسم الكامل</label>
               <div className="relative">
                 <User className="absolute right-3 top-2.5 text-gray-400 w-4 h-4" />
                 <input 
                    type="text" 
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full pr-9 pl-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                    placeholder="الاسم"
                 />
               </div>
             </div>

             <div className="space-y-1">
               <label className="text-xs font-medium text-gray-700 dark:text-gray-300">البريد الإلكتروني</label>
               <div className="relative">
                 <Mail className="absolute right-3 top-2.5 text-gray-400 w-4 h-4" />
                 <input 
                    type="email" 
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full pr-9 pl-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                    placeholder="example@school.com"
                 />
               </div>
             </div>

             <div className="space-y-1">
               <label className="text-xs font-medium text-gray-700 dark:text-gray-300">كلمة المرور</label>
               <div className="relative">
                 <Lock className="absolute right-3 top-2.5 text-gray-400 w-4 h-4" />
                 <input 
                    type="password" 
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pr-9 pl-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                    placeholder="••••••"
                 />
               </div>
             </div>

             {role === UserRole.TEACHER && (
               <>
                 <div className="space-y-1">
                   <label className="text-xs font-medium text-gray-700 dark:text-gray-300">المادة / التخصص</label>
                   <div className="relative">
                     <Book className="absolute right-3 top-2.5 text-gray-400 w-4 h-4" />
                     <input 
                        type="text" 
                        required
                        value={subject}
                        onChange={e => setSubject(e.target.value)}
                        className="w-full pr-9 pl-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                        placeholder="مثال: رياضيات"
                     />
                   </div>
                 </div>
                 
                 <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">الصفة الوظيفية</label>
                    <div className="relative">
                     <Briefcase className="absolute right-3 top-2.5 text-gray-400 w-4 h-4" />
                     <select
                       value={status}
                       onChange={e => setStatus(e.target.value as TeacherStatus)}
                       className="w-full pr-9 pl-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm appearance-none"
                     >
                       <option value="ORIGINAL">أساسي</option>
                       <option value="SECONDED">منتدب</option>
                       <option value="RETIRED">معاش</option>
                       <option value="WAGE">بالأجر</option>
                     </select>
                    </div>
                 </div>
               </>
             )}

             <button 
               type="submit" 
               disabled={isLoading}
               className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-2.5 mt-4 rounded-lg transition-colors flex items-center justify-center gap-2"
             >
               {isLoading ? (
                 <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
               ) : (
                 'تسجيل حساب'
               )}
             </button>
          </form>

          <div className="mt-4 text-center pt-4 border-t border-gray-100 dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              لديك حساب بالفعل؟{' '}
              <button 
                onClick={onNavigateToLogin}
                className="text-primary-600 font-bold hover:underline"
              >
                تسجيل الدخول
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
