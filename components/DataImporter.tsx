
import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle, Download, XCircle, FileText as FileTextIcon } from 'lucide-react';
import { Teacher, SchoolClass, Subject, UserRole, Assignment, Announcement } from '../types';

interface DataImporterProps {
  teachers?: Teacher[]; // Optional because it might not be needed for simple imports, but needed for Assignments
  classes?: SchoolClass[];
  subjects?: Subject[];
  onImportTeachers: (teachers: Teacher[]) => void;
  onImportClasses: (classes: SchoolClass[]) => void;
  onImportSubjects: (subjects: Subject[]) => void;
  onImportAssignments?: (assignments: Assignment[]) => void;
  onImportAnnouncements?: (announcements: Announcement[]) => void;
}

type ImportType = 'TEACHERS' | 'CLASSES' | 'SUBJECTS' | 'ASSIGNMENTS' | 'ANNOUNCEMENTS';

export const DataImporter: React.FC<DataImporterProps> = ({ 
  teachers = [], classes = [], subjects = [],
  onImportTeachers, onImportClasses, onImportSubjects, onImportAssignments, onImportAnnouncements
}) => {
  const [importType, setImportType] = useState<ImportType>('TEACHERS');
  const [file, setFile] = useState<File | null>(null);
  
  // Announcement Config State
  const [announcementSettings, setAnnouncementSettings] = useState({
    separator: '|',
    defaultDuration: 10,
    defaultType: 'INFO' as 'TIP' | 'INFO' | 'CULTURE' | 'ALERT'
  });

  // Reporting State
  const [error, setError] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError('');
      setSuccessMsg('');
      setValidationErrors([]);
    }
  };

  const processImport = async () => {
    if (!file) {
      setError('يرجى اختيار ملف أولاً');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccessMsg('');
    setValidationErrors([]);

    if (importType === 'ANNOUNCEMENTS' && file.name.endsWith('.txt')) {
       // Special handling for Text files
       const reader = new FileReader();
       reader.onload = (e) => {
         const text = e.target?.result as string;
         if (text) processAnnouncementsText(text);
         setIsLoading(false);
       };
       reader.readAsText(file);
       return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) {
          throw new Error('الملف فارغ أو لا يحتوي على بيانات صالحة');
        }

        switch (importType) {
          case 'TEACHERS':
            processTeachers(jsonData);
            break;
          case 'CLASSES':
            processClasses(jsonData);
            break;
          case 'SUBJECTS':
            processSubjects(jsonData);
            break;
          case 'ASSIGNMENTS':
            if (onImportAssignments) processAssignments(jsonData);
            break;
          case 'ANNOUNCEMENTS':
            // Fallback for Excel import if user uploads xlsx instead of txt
            // For now, we mainly support TXT as requested, but could support Excel too
            setError("يرجى استخدام ملف نصي (.txt) لاستيراد الإعلانات مع الخيارات المحددة.");
            break;
        }
      } catch (err: any) {
        setError(`فشل استيراد الملف: ${err.message}`);
      } finally {
        setIsLoading(false);
      }
    };

    reader.onerror = () => {
      setError('حدث خطأ أثناء قراءة الملف');
      setIsLoading(false);
    };

    reader.readAsArrayBuffer(file);
  };

  const processAnnouncementsText = (text: string) => {
    const lines = text.split('\n');
    const newAnnouncements: Announcement[] = [];
    const errors: string[] = [];
    const { separator, defaultDuration, defaultType } = announcementSettings;

    lines.forEach((line, idx) => {
      const cleanLine = line.trim();
      if (!cleanLine) return;

      const parts = cleanLine.split(separator);
      const content = parts[0]?.trim();
      
      // Optional parts
      const typeRaw = parts[1]?.trim().toUpperCase();
      const durationRaw = parts[2]?.trim();

      let type = defaultType;
      if (['TIP', 'INFO', 'CULTURE', 'ALERT'].includes(typeRaw)) {
         type = typeRaw as any;
      }

      const duration = durationRaw ? parseInt(durationRaw) : defaultDuration;

      if (content) {
         newAnnouncements.push({
           id: `ann_${Date.now()}_${idx}`,
           content,
           type,
           duration: isNaN(duration) ? defaultDuration : duration,
           order: idx + 1, // Simple ordering based on file position
           isActive: true,
           createdAt: new Date().toISOString()
         });
      } else {
         errors.push(`سطر ${idx + 1}: تنسيق غير صحيح.`);
      }
    });

    if (onImportAnnouncements && newAnnouncements.length > 0) {
       onImportAnnouncements(newAnnouncements);
       setSuccessMsg(`تم استيراد ${newAnnouncements.length} إعلان بنجاح.`);
    } else {
       setError("لم يتم العثور على أي إعلانات صالحة في الملف.");
    }
  };

  const processTeachers = (data: any[]) => {
    const newTeachers: Teacher[] = [];
    const errors: string[] = [];

    data.forEach((row: any, idx: number) => {
      const name = row['الاسم'] || row['name'] || row['Name'];
      const subject = row['التخصص'] || row['المادة'] || row['subject'] || row['Subject'];
      const quota = row['النصاب'] || row['quota'] || row['Quota'];
      const rowNum = idx + 2; // +1 for 0-index, +1 for header
      
      if (name) {
        newTeachers.push({
          id: `t_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          name: String(name),
          email: `teacher${Date.now()}_${Math.random().toString(36).substr(2, 4)}@school.com`, 
          role: UserRole.TEACHER,
          subject: String(subject || 'عام'),
          status: 'ORIGINAL',
          supervisionType: 'SPECIAL',
          officialQuota: Number(quota) || 18,
          unavailableDays: [],
          isLocked: false,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`
        });
      } else {
        errors.push(`صف ${rowNum}: حقل 'الاسم' مفقود.`);
      }
    });

    onImportTeachers(newTeachers);
    setValidationErrors(errors);
    setSuccessMsg(`تم استيراد ${newTeachers.length} معلم بنجاح.`);
  };

  const processClasses = (data: any[]) => {
    const newClasses: SchoolClass[] = [];
    const errors: string[] = [];

    data.forEach((row: any, idx: number) => {
      const name = row['اسم الفصل'] || row['الفصل'] || row['name'] || row['Class Name'];
      const quota = row['النصاب'] || row['quota'] || row['Max Periods'];
      const grade = row['الصف'] || row['المرحلة'] || row['grade'] || row['Grade'] || '1';
      const rowNum = idx + 2;

      if (name) {
        newClasses.push({
          id: `c_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          name: String(name),
          gradeLevel: String(grade),
          maxWeeklyPeriods: Number(quota) || 35
        });
      } else {
        errors.push(`صف ${rowNum}: حقل 'اسم الفصل' مفقود.`);
      }
    });

    onImportClasses(newClasses);
    setValidationErrors(errors);
    setSuccessMsg(`تم استيراد ${newClasses.length} فصل بنجاح.`);
  };

  const processSubjects = (data: any[]) => {
    const newSubjects: Subject[] = [];
    const errors: string[] = [];

    data.forEach((row: any, idx: number) => {
      const name = row['اسم المادة'] || row['المادة'] || row['name'] || row['Subject Name'];
      const quota = row['النصاب'] || row['quota'] || row['Default Quota'];
      const rowNum = idx + 2;

      if (name) {
        newSubjects.push({
          id: `s_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          name: String(name),
          defaultWeeklyQuota: Number(quota) || 2
        });
      } else {
        errors.push(`صف ${rowNum}: حقل 'اسم المادة' مفقود.`);
      }
    });

    onImportSubjects(newSubjects);
    setValidationErrors(errors);
    setSuccessMsg(`تم استيراد ${newSubjects.length} مادة بنجاح.`);
  };

  const processAssignments = (data: any[]) => {
    const newAssignments: Assignment[] = [];
    const errors: string[] = [];

    if (!teachers.length || !classes.length || !subjects.length) {
       setError("عفواً، يجب وجود معلمين وفصول ومواد مسجلة في النظام أولاً لربط الإسناد.");
       return;
    }

    data.forEach((row: any, idx: number) => {
      const rowNum = idx + 2;
      const tName = row['المعلم'] || row['teacher'] || row['Teacher Name'];
      const cName = row['الفصل'] || row['class'] || row['Class Name'];
      const sName = row['المادة'] || row['subject'] || row['Subject Name'];
      const count = row['عدد الحصص'] || row['count'] || row['Count'];

      if (tName && cName && sName) {
        const teacher = teachers.find(t => t.name.trim() === String(tName).trim());
        const cls = classes.find(c => c.name.trim() === String(cName).trim());
        const sub = subjects.find(s => s.name.trim() === String(sName).trim());

        // Check specifically what is missing
        const missingFields = [];
        if (!teacher) missingFields.push(`المعلم '${tName}'`);
        if (!cls) missingFields.push(`الفصل '${cName}'`);
        if (!sub) missingFields.push(`المادة '${sName}'`);

        if (teacher && cls && sub) {
           newAssignments.push({
             id: `a_${Date.now()}_${idx}`,
             teacherId: teacher.id,
             classId: cls.id,
             subjectId: sub.id,
             targetWeeklyCount: Number(count) || 1
           });
        } else {
           errors.push(`صف ${rowNum}: لم يتم العثور على (${missingFields.join('، ')}). تأكد من تطابق الاسم تماماً مع المسجل في النظام.`);
        }
      } else {
        errors.push(`صف ${rowNum}: بيانات ناقصة (المعلم، الفصل، أو المادة).`);
      }
    });

    if (onImportAssignments) {
       onImportAssignments(newAssignments);
       setValidationErrors(errors);
       setSuccessMsg(`تم استيراد ${newAssignments.length} عملية إسناد بنجاح.`);
       
       if (errors.length > 0) {
         setError(`يوجد ${errors.length} صفوف لم يتم استيرادها بسبب أخطاء في البيانات. راجع التفاصيل أدناه.`);
       }
    }
  };

  const downloadTemplate = () => {
    let headers = [];
    let filename = '';

    switch(importType) {
      case 'TEACHERS':
        headers = ['الاسم', 'التخصص', 'النصاب'];
        filename = 'teachers_template.xlsx';
        break;
      case 'CLASSES':
        headers = ['اسم الفصل', 'الصف', 'النصاب'];
        filename = 'classes_template.xlsx';
        break;
      case 'SUBJECTS':
        headers = ['اسم المادة', 'النصاب'];
        filename = 'subjects_template.xlsx';
        break;
      case 'ASSIGNMENTS':
        headers = ['المعلم', 'الفصل', 'المادة', 'عدد الحصص'];
        filename = 'assignments_template.xlsx';
        break;
      case 'ANNOUNCEMENTS':
        const separator = announcementSettings.separator;
        const content = `Content ${separator} Type (INFO/TIP/ALERT) ${separator} Duration`;
        const blob = new Blob([
          `مثال على الإعلان الأول ${separator} INFO ${separator} 10\n`,
          `إعلان ثاني هام جداً ${separator} ALERT ${separator} 15\n`,
          `هل تعلم أن الماء مفيد؟ ${separator} TIP\n`,
          `إعلان بسيط يستخدم الإعدادات الافتراضية`
        ], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'announcements_template.txt';
        a.click();
        return;
    }

    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, filename);
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-700/30 p-6 rounded-xl border border-gray-200 dark:border-gray-600 animate-fadeIn">
      <div className="flex items-center gap-2 mb-6 text-gray-800 dark:text-white">
        {importType === 'ANNOUNCEMENTS' ? <FileTextIcon className="text-purple-600" /> : <FileSpreadsheet className="text-green-600" />}
        <h3 className="font-bold text-lg">
          {importType === 'ANNOUNCEMENTS' ? 'استيراد الإعلانات من ملف نصي' : 'استيراد البيانات من Excel'}
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left Side: Controls */}
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">نوع البيانات المراد استيرادها</label>
            <div className="flex bg-white dark:bg-gray-600 rounded-lg p-1 border border-gray-200 dark:border-gray-500 flex-wrap gap-1">
              <button 
                onClick={() => { setImportType('TEACHERS'); setValidationErrors([]); setSuccessMsg(''); setError(''); }}
                className={`flex-1 min-w-[80px] py-2 text-sm rounded-md transition-colors ${importType === 'TEACHERS' ? 'bg-primary-500 text-white shadow' : 'text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-500'}`}
              >
                المعلمين
              </button>
              <button 
                onClick={() => { setImportType('CLASSES'); setValidationErrors([]); setSuccessMsg(''); setError(''); }}
                className={`flex-1 min-w-[80px] py-2 text-sm rounded-md transition-colors ${importType === 'CLASSES' ? 'bg-primary-500 text-white shadow' : 'text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-500'}`}
              >
                الفصول
              </button>
              <button 
                onClick={() => { setImportType('SUBJECTS'); setValidationErrors([]); setSuccessMsg(''); setError(''); }}
                className={`flex-1 min-w-[80px] py-2 text-sm rounded-md transition-colors ${importType === 'SUBJECTS' ? 'bg-primary-500 text-white shadow' : 'text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-500'}`}
              >
                المواد
              </button>
              <button 
                onClick={() => { setImportType('ASSIGNMENTS'); setValidationErrors([]); setSuccessMsg(''); setError(''); }}
                className={`flex-1 min-w-[80px] py-2 text-sm rounded-md transition-colors ${importType === 'ASSIGNMENTS' ? 'bg-primary-500 text-white shadow' : 'text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-500'}`}
              >
                الإسناد
              </button>
              <button 
                onClick={() => { setImportType('ANNOUNCEMENTS'); setValidationErrors([]); setSuccessMsg(''); setError(''); }}
                className={`flex-1 min-w-[80px] py-2 text-sm rounded-md transition-colors ${importType === 'ANNOUNCEMENTS' ? 'bg-purple-600 text-white shadow' : 'text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-500'}`}
              >
                الإعلانات
              </button>
            </div>
          </div>

          {/* Configuration for Announcements */}
          {importType === 'ANNOUNCEMENTS' && (
             <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-100 dark:border-purple-800 space-y-3">
               <h4 className="text-sm font-bold text-purple-800 dark:text-purple-300 mb-2">إعدادات ملف النص (TXT)</h4>
               
               <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 block mb-1">الفاصل (Separator)</label>
                    <input 
                      type="text" 
                      value={announcementSettings.separator}
                      onChange={e => setAnnouncementSettings(prev => ({...prev, separator: e.target.value}))}
                      className="w-full p-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
                      placeholder="|"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 block mb-1">مدة العرض الافتراضية (ث)</label>
                    <input 
                      type="number" 
                      value={announcementSettings.defaultDuration}
                      onChange={e => setAnnouncementSettings(prev => ({...prev, defaultDuration: parseInt(e.target.value)}))}
                      className="w-full p-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 block mb-1">النوع الافتراضي</label>
                    <select 
                      value={announcementSettings.defaultType}
                      onChange={e => setAnnouncementSettings(prev => ({...prev, defaultType: e.target.value as any}))}
                      className="w-full p-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
                    >
                       <option value="INFO">معلومة (INFO)</option>
                       <option value="TIP">نصيحة (TIP)</option>
                       <option value="CULTURE">ثقافة (CULTURE)</option>
                       <option value="ALERT">تنبيه (ALERT)</option>
                    </select>
                  </div>
               </div>
               <p className="text-[10px] text-purple-600 dark:text-purple-400 pt-1">
                  تنسيق السطر: المحتوى {announcementSettings.separator} النوع {announcementSettings.separator} المدة
               </p>
             </div>
          )}

          <div>
             <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
               {importType === 'ANNOUNCEMENTS' ? 'رفع الملف النصي (.txt)' : 'رفع ملف الإكسل (.xlsx)'}
             </label>
             <div className="flex gap-2">
               <input 
                 type="file" 
                 ref={fileInputRef}
                 onChange={handleFileChange}
                 accept={importType === 'ANNOUNCEMENTS' ? ".txt" : ".xlsx, .xls"}
                 className="hidden"
               />
               <button 
                 onClick={() => fileInputRef.current?.click()}
                 className={`flex-1 border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center transition-colors cursor-pointer ${importType === 'ANNOUNCEMENTS' ? 'border-purple-300 text-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/10' : 'border-gray-300 dark:border-gray-500 text-gray-500 hover:bg-white dark:hover:bg-gray-600'}`}
               >
                 <Upload size={24} className="mb-2" />
                 <span className="text-sm">{file ? file.name : (importType === 'ANNOUNCEMENTS' ? 'اختر ملف نصي...' : 'اختر ملف إكسل...')}</span>
               </button>
             </div>
          </div>

          <button 
            onClick={processImport}
            disabled={!file || isLoading}
            className={`w-full text-white py-3 rounded-lg font-bold shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${importType === 'ANNOUNCEMENTS' ? 'bg-purple-600 hover:bg-purple-700' : 'bg-green-600 hover:bg-green-700'}`}
          >
            {isLoading ? 'جاري المعالجة...' : 'بدء الاستيراد'}
          </button>
          
          <button 
             onClick={downloadTemplate}
             className="w-full text-primary-600 hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-900/20 py-2 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Download size={16} />
            {importType === 'ANNOUNCEMENTS' ? 'تحميل نموذج الملف النصي' : 'تحميل نموذج قالب Excel'}
          </button>
        </div>

        {/* Right Side: Instructions & Feedback */}
        <div className="flex flex-col h-full">
           <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 mb-4">
               <h4 className="font-bold text-gray-800 dark:text-white mb-4">تعليمات الاستيراد</h4>
               <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-2 list-disc list-inside">
                 {importType === 'TEACHERS' && <li>الأعمدة: <b>الاسم</b>، <b>التخصص</b>، <b>النصاب</b>.</li>}
                 {importType === 'CLASSES' && <li>الأعمدة: <b>اسم الفصل</b>، <b>الصف</b>، <b>النصاب</b>.</li>}
                 {importType === 'SUBJECTS' && <li>الأعمدة: <b>اسم المادة</b>، <b>النصاب</b>.</li>}
                 {importType === 'ASSIGNMENTS' && (
                   <>
                     <li>الأعمدة: <b>المعلم</b>، <b>الفصل</b>، <b>المادة</b>، <b>عدد الحصص</b>.</li>
                     <li className="text-amber-600 font-bold text-xs">يجب أن تكون الأسماء مطابقة تماماً لما هو مسجل في النظام.</li>
                   </>
                 )}
                 {importType === 'ANNOUNCEMENTS' && (
                   <>
                     <li>استخدم ملف نصي بسيط (Notepad).</li>
                     <li>كل سطر يعتبر إعلاناً مستقلاً.</li>
                     <li>استخدم الفاصل المحدد (الافتراضي |) لفصل المحتوى عن النوع والمدة.</li>
                     <li>إذا لم تحدد النوع أو المدة، سيتم استخدام القيم الافتراضية.</li>
                   </>
                 )}
               </ul>
           </div>

           {/* Feedback Area */}
           <div className="flex-1 space-y-4">
              {successMsg && (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg flex items-start gap-3 text-green-700 dark:text-green-300">
                  <CheckCircle className="shrink-0 mt-0.5" size={18} />
                  <p className="text-sm font-bold">{successMsg}</p>
                </div>
              )}

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg flex items-start gap-3 text-red-700 dark:text-red-300">
                  <AlertCircle className="shrink-0 mt-0.5" size={18} />
                  <p className="text-sm font-bold">{error}</p>
                </div>
              )}
              
              {/* Detailed Validation Log */}
              {validationErrors.length > 0 && (
                <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/50 rounded-lg overflow-hidden flex flex-col max-h-60">
                   <div className="bg-amber-100 dark:bg-amber-900/30 px-4 py-2 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center gap-2">
                     <XCircle size={14} />
                     تفاصيل الأخطاء ({validationErrors.length})
                   </div>
                   <div className="overflow-y-auto p-4 space-y-2 custom-scrollbar">
                     {validationErrors.map((err, idx) => (
                       <div key={idx} className="text-xs text-amber-800 dark:text-amber-300 border-b border-amber-100 dark:border-amber-800/50 pb-1 last:border-0">
                         • {err}
                       </div>
                     ))}
                   </div>
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};
