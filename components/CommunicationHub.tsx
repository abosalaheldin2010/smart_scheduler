
import React, { useState, useRef, useEffect } from 'react';
import { 
  Bell, MessageSquare, Send, Search, Paperclip, Image as ImageIcon, 
  FileText, X, Check, CheckCheck, User, Radio, Trash2, Download 
} from 'lucide-react';
import { User as UserType, ChatMessage, Notification, Attachment } from '../types';

interface CommunicationHubProps {
  currentUser: UserType;
  users: UserType[]; // List of all users to chat with
  messages: ChatMessage[];
  notifications: Notification[];
  onSendMessage: (msg: ChatMessage) => void;
  onMarkNotificationRead: (id: string) => void;
  onDeleteNotification: (id: string) => void;
}

export const CommunicationHub: React.FC<CommunicationHubProps> = ({
  currentUser, users, messages, notifications, onSendMessage, onMarkNotificationRead, onDeleteNotification
}) => {
  const [activeTab, setActiveTab] = useState<'NOTIFICATIONS' | 'CHAT' | 'BROADCAST'>('CHAT');
  
  // Chat State
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [messageText, setMessageText] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  
  // Broadcast State
  const [broadcastMessage, setBroadcastMessage] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedUserId, activeTab]);

  // Derived Data
  const filteredUsers = users.filter(u => 
    u.id !== currentUser.id && 
    u.name.toLowerCase().includes(chatSearch.toLowerCase())
  );

  const currentConversation = messages.filter(m => 
    (m.senderId === currentUser.id && m.receiverId === selectedUserId) ||
    (m.senderId === selectedUserId && m.receiverId === currentUser.id)
  ).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  // --- Handlers ---

  const handleSendMessage = () => {
    if ((!messageText.trim() && attachments.length === 0) || !selectedUserId) return;

    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      senderId: currentUser.id,
      receiverId: selectedUserId,
      content: messageText,
      timestamp: new Date().toISOString(),
      read: false,
      attachments: attachments
    };

    onSendMessage(newMsg);
    setMessageText('');
    setAttachments([]);
  };

  const handleSendBroadcast = () => {
    if (!broadcastMessage.trim()) return;
    
    // In a real app, this would be a specific API call. 
    // Here we treat it as a system notification or a mass message.
    // For now, let's just create a ChatMessage with receiver 'ALL'
    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      senderId: currentUser.id,
      receiverId: 'ALL',
      content: broadcastMessage,
      timestamp: new Date().toISOString(),
      read: false
    };

    onSendMessage(newMsg);
    setBroadcastMessage('');
    alert('تم إرسال التعميم بنجاح');
  };

  // --- File Handling ---

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Simple mock upload: convert to Base64
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        const type = file.type.startsWith('image/') ? 'IMAGE' : 'FILE';
        
        const newAtt: Attachment = {
          id: Date.now().toString(),
          name: file.name,
          type,
          url: base64,
          size: (file.size / 1024).toFixed(1) + ' KB'
        };
        
        setAttachments(prev => [...prev, newAtt]);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-140px)] bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      
      {/* Sidebar Navigation */}
      <div className="w-full md:w-64 bg-gray-50 dark:bg-gray-700/30 border-l border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex gap-1 bg-white dark:bg-gray-700 p-1 rounded-lg shadow-sm">
             <button 
               onClick={() => setActiveTab('CHAT')}
               className={`flex-1 py-2 text-xs font-bold rounded flex items-center justify-center gap-1 transition-colors ${activeTab === 'CHAT' ? 'bg-primary-500 text-white shadow' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600'}`}
             >
               <MessageSquare size={14} />
               محادثات
             </button>
             <button 
               onClick={() => setActiveTab('NOTIFICATIONS')}
               className={`flex-1 py-2 text-xs font-bold rounded flex items-center justify-center gap-1 transition-colors ${activeTab === 'NOTIFICATIONS' ? 'bg-primary-500 text-white shadow' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600'}`}
             >
               <Bell size={14} />
               إشعارات
             </button>
          </div>
        </div>

        {activeTab === 'CHAT' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-3 py-2">
              <div className="relative">
                <Search className="absolute right-3 top-2.5 text-gray-400 w-4 h-4" />
                <input 
                  type="text" 
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="بحث عن مستخدم..."
                  className="w-full pr-9 pl-3 py-2 text-sm border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {filteredUsers.map(user => (
                <button
                  key={user.id}
                  onClick={() => setSelectedUserId(user.id)}
                  className={`w-full text-right p-3 flex items-center gap-3 hover:bg-white dark:hover:bg-gray-700 transition-colors border-b border-gray-100 dark:border-gray-700/50 last:border-0 ${selectedUserId === user.id ? 'bg-white dark:bg-gray-700 border-r-4 border-r-primary-500' : ''}`}
                >
                  <div className="relative">
                    <img src={user.avatar} alt="" className="w-10 h-10 rounded-full" />
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full"></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm text-gray-900 dark:text-gray-100 truncate">{user.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.role === 'ADMIN' ? 'مدير النظام' : user.email}</div>
                  </div>
                </button>
              ))}
            </div>

            <div className="p-3 border-t border-gray-200 dark:border-gray-700">
               <button 
                 onClick={() => setActiveTab('BROADCAST')}
                 className="w-full py-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-300 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors"
               >
                 <Radio size={16} />
                 إرسال تعميم (SMS)
               </button>
            </div>
          </div>
        )}

        {activeTab === 'NOTIFICATIONS' && (
          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
            {notifications.length === 0 && (
              <div className="text-center p-8 text-gray-400 text-sm">لا توجد إشعارات</div>
            )}
            {notifications.map(n => (
              <div key={n.id} className={`p-3 rounded-lg border text-right transition-all ${n.read ? 'bg-white dark:bg-gray-700 border-gray-100 dark:border-gray-600' : 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800'}`}>
                <p className="text-sm text-gray-800 dark:text-gray-200 mb-1">{n.message}</p>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-[10px] text-gray-400">{new Date(n.timestamp).toLocaleTimeString('ar-EG')}</span>
                  <div className="flex gap-2">
                     {!n.read && (
                       <button onClick={() => onMarkNotificationRead(n.id)} className="text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900 p-1 rounded" title="تحديد كمقروء">
                         <Check size={14} />
                       </button>
                     )}
                     <button onClick={() => onDeleteNotification(n.id)} className="text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 p-1 rounded" title="حذف">
                       <Trash2 size={14} />
                     </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-gray-50/50 dark:bg-gray-900/50">
        
        {/* CHAT VIEW */}
        {activeTab === 'CHAT' && (
          selectedUserId ? (
            <>
              {/* Chat Header */}
              <div className="h-16 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-6 flex items-center justify-between shadow-sm z-10">
                <div className="flex items-center gap-3">
                   <img src={users.find(u => u.id === selectedUserId)?.avatar} className="w-10 h-10 rounded-full" alt="" />
                   <div>
                     <h3 className="font-bold text-gray-900 dark:text-white">{users.find(u => u.id === selectedUserId)?.name}</h3>
                     <span className="flex items-center gap-1 text-xs text-green-500">
                       <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                       متصل الآن
                     </span>
                   </div>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-gray-50 dark:bg-gray-900">
                {currentConversation.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <MessageSquare size={48} className="mb-4 opacity-20" />
                    <p>ابدأ المحادثة الآن...</p>
                  </div>
                ) : (
                  currentConversation.map((msg) => {
                    const isMe = msg.senderId === currentUser.id;
                    return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-start' : 'justify-end'}`}>
                        <div className={`max-w-[80%] md:max-w-[60%] rounded-2xl p-4 shadow-sm ${
                          isMe 
                          ? 'bg-primary-600 text-white rounded-br-none' 
                          : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-none border border-gray-100 dark:border-gray-700'
                        }`}>
                          {msg.content && <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>}
                          
                          {/* Attachments Rendering */}
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className={`mt-2 space-y-2 ${msg.content ? 'pt-2 border-t border-white/20' : ''}`}>
                               {msg.attachments.map((att, idx) => (
                                 <div key={idx} className="rounded-lg overflow-hidden">
                                   {att.type === 'IMAGE' ? (
                                     <div className="relative group">
                                       <img src={att.url} alt={att.name} className="max-w-full h-auto rounded-lg max-h-60 object-cover cursor-pointer" />
                                       <a 
                                         href={att.url} 
                                         download={att.name}
                                         className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
                                       >
                                         <Download size={24} />
                                       </a>
                                     </div>
                                   ) : (
                                     <div className={`flex items-center gap-3 p-3 rounded-lg ${isMe ? 'bg-primary-700' : 'bg-gray-100 dark:bg-gray-700'}`}>
                                       <div className="bg-white/20 p-2 rounded">
                                         <FileText size={20} />
                                       </div>
                                       <div className="flex-1 min-w-0">
                                         <div className="font-bold text-xs truncate">{att.name}</div>
                                         <div className="text-[10px] opacity-70">{att.size}</div>
                                       </div>
                                       <a href={att.url} download={att.name} className="p-1 hover:bg-white/20 rounded">
                                         <Download size={16} />
                                       </a>
                                     </div>
                                   )}
                                 </div>
                               ))}
                            </div>
                          )}

                          <div className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${isMe ? 'text-primary-100' : 'text-gray-400'}`}>
                             <span>{new Date(msg.timestamp).toLocaleTimeString('ar-EG', {hour: '2-digit', minute:'2-digit'})}</span>
                             {isMe && (
                               msg.read ? <CheckCheck size={12} /> : <Check size={12} />
                             )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
                {/* Pending Attachments Preview */}
                {attachments.length > 0 && (
                  <div className="flex gap-2 mb-2 overflow-x-auto py-2">
                    {attachments.map(att => (
                      <div key={att.id} className="relative shrink-0 w-16 h-16 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 overflow-hidden group">
                        {att.type === 'IMAGE' ? (
                          <img src={att.url} className="w-full h-full object-cover" alt="" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-500">
                            <FileText size={24} />
                          </div>
                        )}
                        <button 
                          onClick={() => removeAttachment(att.id)}
                          className="absolute top-0 right-0 bg-red-500 text-white p-0.5 rounded-bl opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input 
                     type="file" 
                     ref={fileInputRef} 
                     className="hidden" 
                     onChange={handleFileSelect}
                     multiple={false} // Simple single file for now
                  />
                  <button 
                    onClick={triggerFileUpload}
                    className="p-2 text-gray-400 hover:text-primary-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                    title="إرفاق ملف أو صورة"
                  >
                    <Paperclip size={20} />
                  </button>
                  
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="اكتب رسالتك هنا..."
                      className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full py-3 px-5 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white placeholder-gray-400"
                    />
                  </div>
                  
                  <button 
                    onClick={handleSendMessage}
                    disabled={!messageText.trim() && attachments.length === 0}
                    className="p-3 bg-primary-600 text-white rounded-full hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all hover:scale-105 active:scale-95"
                  >
                    <Send size={20} className={messageText.trim() || attachments.length > 0 ? 'ml-0.5' : ''} />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-gray-50/30 dark:bg-gray-900/50">
               <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                 <User size={40} className="opacity-50" />
               </div>
               <h3 className="text-xl font-bold text-gray-600 dark:text-gray-300">لم يتم تحديد محادثة</h3>
               <p className="text-sm mt-2">اختر مستخدماً من القائمة الجانبية للبدء</p>
            </div>
          )
        )}

        {/* BROADCAST VIEW */}
        {activeTab === 'BROADCAST' && (
          <div className="flex-1 flex flex-col p-8 items-center justify-center bg-gray-50 dark:bg-gray-900">
             <div className="w-full max-w-2xl bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-4 mb-6">
                   <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                     <Radio size={24} />
                   </div>
                   <div>
                     <h2 className="text-2xl font-bold text-gray-900 dark:text-white">إرسال تعميم عام</h2>
                     <p className="text-gray-500 dark:text-gray-400">إرسال رسالة لجميع المعلمين والموظفين في النظام</p>
                   </div>
                </div>

                <div className="space-y-4">
                   <div>
                     <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">نص الرسالة</label>
                     <textarea 
                       value={broadcastMessage}
                       onChange={(e) => setBroadcastMessage(e.target.value)}
                       rows={6}
                       className="w-full p-4 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                       placeholder="اكتب نص التعميم هنا..."
                     ></textarea>
                   </div>
                   
                   <div className="flex justify-end pt-4">
                      <button 
                        onClick={handleSendBroadcast}
                        disabled={!broadcastMessage.trim()}
                        className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-200 dark:shadow-none transition-all flex items-center gap-2"
                      >
                        <Send size={18} />
                        إرسال للجميع
                      </button>
                   </div>
                </div>

                <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                   <h4 className="text-xs font-bold text-gray-400 uppercase mb-3">سجل آخر التعميمات</h4>
                   <div className="space-y-2">
                      {messages.filter(m => m.receiverId === 'ALL').slice(-3).reverse().map(m => (
                        <div key={m.id} className="text-sm p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-gray-600 dark:text-gray-300 flex justify-between">
                           <span className="truncate flex-1">{m.content}</span>
                           <span className="text-xs text-gray-400 whitespace-nowrap ml-2">{new Date(m.timestamp).toLocaleDateString()}</span>
                        </div>
                      ))}
                      {messages.filter(m => m.receiverId === 'ALL').length === 0 && (
                        <div className="text-center text-xs text-gray-400 py-2">لا يوجد تعميمات سابقة</div>
                      )}
                   </div>
                </div>
             </div>
          </div>
        )}

      </div>
    </div>
  );
};
