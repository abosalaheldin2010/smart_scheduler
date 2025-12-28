
import React, { useState, useEffect } from 'react';
import { Bell, CheckCheck, Info, AlertCircle } from 'lucide-react';
import { Notification } from '../types';

interface NotificationPanelProps {
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({ notifications, onMarkAsRead, isOpen, onClose }) => {
  const [shouldRender, setShouldRender] = useState(false);
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsAnimatingOut(false);
    } else if (shouldRender) {
      setIsAnimatingOut(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setIsAnimatingOut(false);
      }, 200); // Duration matches CSS animation
      return () => clearTimeout(timer);
    }
  }, [isOpen, shouldRender]);

  if (!shouldRender) return null;

  return (
    <div 
      className={`absolute left-4 top-16 w-80 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md shadow-xl rounded-lg border border-gray-100 dark:border-gray-700 z-50 overflow-hidden 
      ${isAnimatingOut ? 'animate-fadeOut' : 'animate-fadeIn'}`}
    >
      <div className="bg-primary-600 p-3 flex justify-between items-center text-white">
        <h3 className="font-bold text-sm flex items-center gap-2">
          <Bell className="w-4 h-4" />
          الإشعارات
        </h3>
        <button onClick={onClose} className="hover:bg-primary-700 p-1 rounded text-xs">إغلاق</button>
      </div>
      
      <div className="max-h-96 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">
            لا توجد إشعارات جديدة
          </div>
        ) : (
          notifications.map((notif) => (
            <div 
              key={notif.id} 
              className={`p-4 border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${!notif.read ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''} animate-fadeIn`}
              onClick={() => onMarkAsRead(notif.id)}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-1 min-w-[20px]`}>
                  {notif.type === 'UPDATE' && <CheckCheck className="w-5 h-5 text-green-500" />}
                  {notif.type === 'INFO' && <Info className="w-5 h-5 text-blue-500" />}
                  {notif.type === 'ALERT' && <AlertCircle className="w-5 h-5 text-amber-500" />}
                </div>
                <div className="flex-1">
                  <p className={`text-sm ${!notif.read ? 'font-semibold text-gray-900 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>
                    {notif.message}
                  </p>
                  <span className="text-xs text-gray-400 mt-1 block">
                    {new Date(notif.timestamp).toLocaleTimeString('ar-EG')}
                  </span>
                </div>
                {!notif.read && <div className="w-2 h-2 bg-primary-500 rounded-full mt-2"></div>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
