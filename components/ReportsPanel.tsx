
import React, { useState } from 'react';
import { Teacher, Assignment, TeacherSchedule } from '../types';
import { FileText, Printer, DollarSign, Briefcase, UserX } from 'lucide-react';

interface ReportsPanelProps {
  teachers: Teacher[];
  assignments: Assignment[];
  schedules?: TeacherSchedule[];
}

export const ReportsPanel: React.FC<ReportsPanelProps> = ({ teachers, assignments, schedules = [] }) => {
  const [printSection, setPrintSection] = useState<string | null>(null);
  
  // Logic for Overtime Report
  const overtimeTeachers = teachers.map(t => {
    const totalAssigned = assignments
      .filter(a => a.teacherId === t.id)
      .reduce((sum, a) => sum + a.targetWeeklyCount, 0);
    
    const overtime = Math.max(0, totalAssigned - t.officialQuota);
    return { teacher: t, totalAssigned, overtime };
  }).filter(x => x.teacher.status === 'ORIGINAL' && x.overtime > 0);

  // Logic for Wage/Retired Report (Billable Classes)
  const billableTeachers = teachers.filter(t => t.status === 'RETIRED' || t.status === 'WAGE' || t.status === 'SECONDED');
  const billableData = billableTeachers.map(t => {
    const totalAssigned = assignments
      .filter(a => a.teacherId === t.id)
      .reduce((sum, a) => sum + a.targetWeeklyCount, 0);
    return { teacher: t, totalAssigned };
  }).filter(x => x.totalAssigned > 0);

  // Logic for Substitute Report
  const substituteData = teachers.map(t => {
    const teacherSchedule = schedules.find(s => s.teacherId === t.id);
    const subCount = teacherSchedule?.items.filter(i => i.isSubstitute).length || 0;
    return { teacher: t, subCount };
  }).filter(x => x.subCount > 0);

  const handlePrint = (sectionId?: string) => {
    if (sectionId) setPrintSection(sectionId);
    // Small delay to allow state to update before printing
    setTimeout(() => {
      window.print();
      // Reset after print dialog closes (approximate)
      if (sectionId) setPrintSection(null);
    }, 200);
  };

  return (
    <div className="space-y-8 print:p-0 print:space-y-4">
      
      {/* Header for Screen Only */}
      <div className={`flex justify-between items-center print:hidden bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm ${printSection ? 'hidden' : ''}`}>
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">التقارير المالية والإدارية</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">كشوف الأجر الإضافي وحصص المعلمين بالحصة/المعاش والاحتياطي</p>
        </div>
        <button 
          onClick={() => handlePrint()}
          className="bg-gray-900 hover:bg-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Printer size={18} />
          طباعة الكل
        </button>
      </div>

      {/* Substitutes Report */}
      <div className={`bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 print:shadow-none print:border-none print:p-0 ${printSection && printSection !== 'SUB' ? 'print:hidden' : ''}`}>
        <div className="flex items-center justify-between mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
          <div className="flex items-center gap-2">
            <UserX className="w-6 h-6 text-orange-600" />
            <h3 className="text-lg font-bold text-gray-800 dark:text-white">تقرير حصص الاحتياطي (الموزعة حالياً)</h3>
          </div>
          <button 
            onClick={() => handlePrint('SUB')}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700 print:hidden"
            title="طباعة هذا التقرير فقط"
          >
            <Printer size={18} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse border border-gray-300 dark:border-gray-600 text-sm">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-right">المعلم</th>
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-center">التخصص</th>
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-center bg-orange-50 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200">عدد حصص الاحتياطي</th>
              </tr>
            </thead>
            <tbody>
              {substituteData.length === 0 ? (
                <tr><td colSpan={3} className="p-4 text-center text-gray-500 dark:text-gray-400">لا يوجد حصص احتياطي مسجلة حالياً.</td></tr>
              ) : (
                substituteData.map((item, idx) => (
                  <tr key={idx} className="bg-white dark:bg-gray-800">
                    <td className="border border-gray-300 dark:border-gray-600 p-2 font-medium text-gray-900 dark:text-gray-100">{item.teacher.name}</td>
                    <td className="border border-gray-300 dark:border-gray-600 p-2 text-center text-gray-700 dark:text-gray-300">{item.teacher.subject}</td>
                    <td className="border border-gray-300 dark:border-gray-600 p-2 text-center font-bold bg-orange-50 dark:bg-orange-900/30 text-gray-900 dark:text-gray-100">{item.subCount}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Overtime Report */}
      <div className={`bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 print:shadow-none print:border-none print:p-0 ${printSection && printSection !== 'OVER' ? 'print:hidden' : ''}`}>
        <div className="flex items-center justify-between mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
          <div className="flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-green-600" />
            <h3 className="text-lg font-bold text-gray-800 dark:text-white">تقرير حصص الزيادة (فوق النصاب)</h3>
          </div>
          <button 
            onClick={() => handlePrint('OVER')}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700 print:hidden"
            title="طباعة هذا التقرير فقط"
          >
            <Printer size={18} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse border border-gray-300 dark:border-gray-600 text-sm">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-right">المعلم</th>
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-center">التخصص</th>
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-center">النصاب القانوني</th>
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-center">المسند فعلياً</th>
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-center bg-green-50 dark:bg-green-900/30 text-green-800 dark:text-green-200">عدد حصص الزيادة</th>
              </tr>
            </thead>
            <tbody>
              {overtimeTeachers.length === 0 ? (
                <tr><td colSpan={5} className="p-4 text-center text-gray-500 dark:text-gray-400">لا يوجد معلمون لديهم حصص زيادة حالياً.</td></tr>
              ) : (
                overtimeTeachers.map((item, idx) => (
                  <tr key={idx} className="bg-white dark:bg-gray-800">
                    <td className="border border-gray-300 dark:border-gray-600 p-2 font-medium text-gray-900 dark:text-gray-100">{item.teacher.name}</td>
                    <td className="border border-gray-300 dark:border-gray-600 p-2 text-center text-gray-700 dark:text-gray-300">{item.teacher.subject}</td>
                    <td className="border border-gray-300 dark:border-gray-600 p-2 text-center text-gray-700 dark:text-gray-300">{item.teacher.officialQuota}</td>
                    <td className="border border-gray-300 dark:border-gray-600 p-2 text-center text-gray-700 dark:text-gray-300">{item.totalAssigned}</td>
                    <td className="border border-gray-300 dark:border-gray-600 p-2 text-center font-bold bg-green-50 dark:bg-green-900/30 text-gray-900 dark:text-gray-100">{item.overtime}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Billable Report */}
      <div className={`bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 print:shadow-none print:border-none print:p-0 ${printSection && printSection !== 'BILL' ? 'print:hidden' : ''}`}>
        <div className="flex items-center justify-between mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
          <div className="flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-blue-600" />
            <h3 className="text-lg font-bold text-gray-800 dark:text-white">تقرير المعلمين (بالأجر / معاش / منتدب)</h3>
          </div>
          <button 
            onClick={() => handlePrint('BILL')}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700 print:hidden"
            title="طباعة هذا التقرير فقط"
          >
            <Printer size={18} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse border border-gray-300 dark:border-gray-600 text-sm">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-right">المعلم</th>
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-center">الصفة</th>
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-center">التخصص</th>
                <th className="border border-gray-300 dark:border-gray-600 p-2 text-center bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200">إجمالي الحصص المستحقة</th>
              </tr>
            </thead>
            <tbody>
              {billableData.length === 0 ? (
                <tr><td colSpan={4} className="p-4 text-center text-gray-500 dark:text-gray-400">لا يوجد بيانات للعرض.</td></tr>
              ) : (
                billableData.map((item, idx) => (
                  <tr key={idx} className="bg-white dark:bg-gray-800">
                    <td className="border border-gray-300 dark:border-gray-600 p-2 font-medium text-gray-900 dark:text-gray-100">{item.teacher.name}</td>
                    <td className="border border-gray-300 dark:border-gray-600 p-2 text-center text-gray-700 dark:text-gray-300">
                      {item.teacher.status === 'RETIRED' && 'معاش'}
                      {item.teacher.status === 'WAGE' && 'بالأجر'}
                      {item.teacher.status === 'SECONDED' && 'منتدب'}
                    </td>
                    <td className="border border-gray-300 dark:border-gray-600 p-2 text-center text-gray-700 dark:text-gray-300">{item.teacher.subject}</td>
                    <td className="border border-gray-300 dark:border-gray-600 p-2 text-center font-bold bg-blue-50 dark:bg-blue-900/30 text-gray-900 dark:text-gray-100">{item.totalAssigned}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="hidden print:block text-center text-xs text-gray-400 mt-8 pt-4 border-t">
        تم استخراج هذا التقرير من نظام المجدول الذكي - بتاريخ {new Date().toLocaleDateString('ar-EG')}
      </div>
    </div>
  );
};
