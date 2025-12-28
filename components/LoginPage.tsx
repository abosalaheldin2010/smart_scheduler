
import React, { useState, useEffect, useRef } from 'react';
import { LogIn, Lock, Mail, ShieldCheck, UserCheck, QrCode, X } from 'lucide-react';
import { authService } from '../services/authService';
import { User } from '../types';
import { Html5QrcodeScanner } from 'html5-qrcode';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
  onNavigateToRegister: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onNavigateToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Scanner ref to handle cleanup
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    if (isScanning) {
       // Initialize scanner
       const scanner = new Html5QrcodeScanner(
          "reader",
          { fps: 10, qrbox: { width: 250, height: 250 } },
          /* verbose= */ false
       );
       
       scanner.render((decodedText) => {
          handleQrScan(decodedText);
          scanner.clear();
          setIsScanning(false);
       }, (error) => {
          // ignore scan errors, they happen every frame
       });
       
       scannerRef.current = scanner;
    } else {
       if (scannerRef.current) {
         try { scannerRef.current.clear(); } catch(e) {}
       }
    }

    return () => {
       if (scannerRef.current) {
         try { scannerRef.current.clear(); } catch(e) {}
       }
    }
  }, [isScanning]);

  const handleQrScan = (data: string) => {
    try {
       setIsLoading(true);
       const user = authService.loginWithQr(data);
       onLoginSuccess(user);
    } catch (err: any) {
       setError(err.message);
       setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(email, password);
  };

  const login = (u: string, p: string) => {
    setError('');
    setIsLoading(true);
    
    try {
      // Simulate network delay
      setTimeout(() => {
        try {
            const user = authService.login(u, p);
            onLoginSuccess(user);
        } catch (err: any) {
            setError(err.message);
            setIsLoading(false);
        }
      }, 800);
    } catch (err) {
      setIsLoading(false);
    }
  };

  const fillDemo = (role: 'ADMIN' | 'TEACHER') => {
    if (role === 'ADMIN') {
      setEmail('admin@school.com');
      setPassword('123');
      login('admin@school.com', '123');
    } else {
      setEmail('teacher@school.com');
      setPassword('123');
      login('teacher@school.com', '123');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4 transition-colors duration-200" dir="rtl">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col transition-colors duration-200 relative">
        
        {/* QR Scanner Overlay */}
        {isScanning && (
          <div className="absolute inset-0 z-50 bg-white dark:bg-gray-800 flex flex-col items-center justify-center p-6 animate-fadeIn">
             <h3 className="text-lg font-bold mb-4 text-gray-800 dark:text-white">امسح رمز QR للدخول</h3>
             <div id="reader" className="w-full max-w-sm rounded-lg overflow-hidden border-2 border-indigo-500"></div>
             <button 
               onClick={() => setIsScanning(false)}
               className="mt-6 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-6 py-2 rounded-lg font-bold flex items-center gap-2"
             >
               <X size={20} /> إلغاء
             </button>
          </div>
        )}

        <div className="bg-primary-600 p-8 text-center">
           <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
             <Lock className="text-white w-8 h-8" />
           </div>
           <h1 className="text-2xl font-bold text-white mb-2">تسجيل الدخول</h1>
           <p className="text-blue-100 text-sm">نظام المجدول الذكي للجداول المدرسية</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
             {error && (
               <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm text-center border border-red-100 dark:border-red-800">
                 {error}
               </div>
             )}

             <div className="space-y-2">
               <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block">البريد الإلكتروني</label>
               <div className="relative">
                 <Mail className="absolute right-3 top-3 text-gray-400 w-5 h-5" />
                 <input 
                    type="text" 
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full pr-10 pl-4 py-2.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all outline-none"
                    placeholder="example@school.com"
                 />
               </div>
             </div>

             <div className="space-y-2">
               <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block">كلمة المرور</label>
               <div className="relative">
                 <Lock className="absolute right-3 top-3 text-gray-400 w-5 h-5" />
                 <input 
                    type="password" 
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pr-10 pl-4 py-2.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all outline-none"
                    placeholder="••••••••"
                 />
               </div>
             </div>

             <div className="flex gap-3">
               <button 
                 type="submit" 
                 disabled={isLoading}
                 className="flex-1 bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
               >
                 {isLoading ? (
                   <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                 ) : (
                   <>
                     <LogIn size={20} />
                     دخول
                   </>
                 )}
               </button>
               
               <button 
                 type="button"
                 onClick={() => setIsScanning(true)}
                 disabled={isLoading}
                 className="px-4 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center justify-center"
                 title="دخول باستخدام QR Code"
               >
                 <QrCode size={24} />
               </button>
             </div>
          </form>

          {/* Demo Login Buttons */}
          <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
            <p className="text-xs text-center text-gray-400 mb-3 font-medium uppercase tracking-wider">دخول سريع (تجريبي)</p>
            <div className="grid grid-cols-2 gap-3">
              <button 
                type="button"
                onClick={() => fillDemo('ADMIN')}
                disabled={isLoading}
                className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all group"
              >
                 <ShieldCheck className="text-purple-500 group-hover:scale-110 transition-transform mb-1" size={20} />
                 <span className="text-xs font-bold text-gray-700 dark:text-gray-300">مدير النظام</span>
              </button>
              <button 
                type="button"
                onClick={() => fillDemo('TEACHER')}
                disabled={isLoading}
                className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all group"
              >
                 <UserCheck className="text-blue-500 group-hover:scale-110 transition-transform mb-1" size={20} />
                 <span className="text-xs font-bold text-gray-700 dark:text-gray-300">معلم</span>
              </button>
            </div>
          </div>

          <div className="mt-6 text-center">
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              ليس لديك حساب؟{' '}
              <button 
                onClick={onNavigateToRegister}
                className="text-primary-600 font-bold hover:underline"
              >
                إنشاء حساب جديد
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
