
import React, { useState, useEffect } from 'react';
import { Announcement, AppSettings, AnnouncementCategory } from '../types';
import { Lightbulb, Info, Sparkles, AlertTriangle, Quote, Megaphone } from 'lucide-react';

interface NewsTickerProps {
  announcements: Announcement[];
  settings: AppSettings;
}

export const NewsTicker: React.FC<NewsTickerProps> = ({ announcements, settings }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  // To handle smooth transitions without gaps, we track if we are currently transitioning
  const [isTransitioning, setIsTransitioning] = useState(false);

  const activeItems = announcements
    .filter(a => a.isActive)
    .sort((a, b) => a.order - b.order);

  useEffect(() => {
    if (activeItems.length === 0) return;

    const currentItem = activeItems[currentIndex];
    const duration = (currentItem.duration || 8) * 1000;

    const timer = setTimeout(() => {
      // Trigger transition state
      setIsTransitioning(true);
      
      // Wait for exit animation to complete half-way before switching index to create overlap effect
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % activeItems.length);
        setIsTransitioning(false);
      }, 500); // Matches CSS transition duration

    }, duration);

    return () => clearTimeout(timer);
  }, [currentIndex, activeItems.length]);

  if (activeItems.length === 0) return null;

  const item = activeItems[currentIndex];
  // Calculate next item for seamless transition if needed (advanced), but key-based is simpler
  
  const category = settings.announcementCategories.find(c => c.id === item.type) || settings.announcementCategories[0];

  // Colors & Styles
  const getStyles = (color: AnnouncementCategory['color']) => {
     switch (color) {
        case 'blue': return { 
            card: 'bg-gradient-to-r from-blue-50 to-white dark:from-blue-900/20 dark:to-gray-800 border-blue-200 dark:border-blue-800', 
            icon: 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300',
            badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
            progress: 'bg-blue-500'
        };
        case 'red': return { 
            card: 'bg-gradient-to-r from-red-50 to-white dark:from-red-900/20 dark:to-gray-800 border-red-200 dark:border-red-800', 
            icon: 'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-300',
            badge: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
            progress: 'bg-red-500'
        };
        case 'amber': return { 
            card: 'bg-gradient-to-r from-amber-50 to-white dark:from-amber-900/20 dark:to-gray-800 border-amber-200 dark:border-amber-800', 
            icon: 'bg-amber-100 text-amber-600 dark:bg-amber-900 dark:text-amber-300',
            badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
            progress: 'bg-amber-500'
        };
        case 'green': return { 
            card: 'bg-gradient-to-r from-green-50 to-white dark:from-green-900/20 dark:to-gray-800 border-green-200 dark:border-green-800', 
            icon: 'bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-300',
            badge: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
            progress: 'bg-green-500'
        };
        case 'purple': return { 
            card: 'bg-gradient-to-r from-purple-50 to-white dark:from-purple-900/20 dark:to-gray-800 border-purple-200 dark:border-purple-800', 
            icon: 'bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-300',
            badge: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
            progress: 'bg-purple-500'
        };
        default: return { 
            card: 'bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 border-gray-200 dark:border-gray-700', 
            icon: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
            badge: 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
            progress: 'bg-gray-500'
        };
     }
  };

  const styles = getStyles(category.color || 'blue');
  const Icon = (() => {
     if (category.id === 'TIP') return Lightbulb;
     if (category.id === 'INFO') return Info;
     if (category.id === 'ALERT') return AlertTriangle;
     if (category.id === 'CULTURE') return Quote;
     return Megaphone;
  })();

  return (
    <div className="mb-6 h-32 relative overflow-hidden rounded-xl shadow-sm hover:shadow-md transition-shadow">
      
      {/* Container for animations */}
      <div key={item.id} className={`absolute inset-0 w-full h-full border rounded-xl flex flex-col justify-center animate-slideUp ${styles.card}`}>
          
          <div className="flex items-center gap-5 px-6">
            {/* Animated Icon */}
            <div className={`shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm rotate-3 transform transition-transform group-hover:rotate-6 ${styles.icon}`}>
               <Icon size={28} className={category.id === 'ALERT' ? "animate-bounce" : ""} />
            </div>

            {/* Content */}
            <div className="flex-1 z-10">
               <div className="flex items-center gap-3 mb-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm ${styles.badge}`}>
                    {category.label}
                  </span>
                  
                  {/* Dots Indicator */}
                  {activeItems.length > 1 && (
                    <div className="flex gap-1.5 opacity-60">
                       {activeItems.map((_, idx) => (
                         <div 
                           key={idx} 
                           className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentIndex ? `w-4 ${styles.progress}` : 'w-1.5 bg-gray-300 dark:bg-gray-600'}`}
                         ></div>
                       ))}
                    </div>
                  )}
               </div>
               
               <p className="text-gray-900 dark:text-white text-lg font-bold leading-relaxed line-clamp-2">
                 {item.content}
               </p>
            </div>
            
            {/* Background Decor */}
            <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-white/40 to-transparent dark:from-black/10 pointer-events-none"></div>
            <Icon size={120} className="absolute -left-4 -bottom-4 opacity-5 pointer-events-none text-current" />
          </div>

          {/* Progress Bar at Bottom */}
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gray-100 dark:bg-gray-700/50">
             <div 
               className={`h-full ${styles.progress} shadow-[0_0_10px_rgba(0,0,0,0.1)]`}
               style={{
                 width: '100%',
                 animation: `shrink-width ${(item.duration || 8)}s linear forwards`
               }}
             ></div>
          </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slideUp {
          animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes shrink-width {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
};
