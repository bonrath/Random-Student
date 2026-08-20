import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Student, Language, isYes, isNo } from '../types';
import { getTranslation } from '../translations';
import { api } from '../services/api';
import { AddEditStudentModal } from '../components/AddEditStudentModal';
import { ImportStudentsModal } from '../components/ImportStudentsModal';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  Users,
  Search,
  UserPlus,
  Upload,
  RefreshCw,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Trophy,
  Filter,
  Download,
  FileSpreadsheet,
} from 'lucide-react';

interface StudentsPageProps {
  students: Student[];
  onRefreshData: () => void;
  currentLang: Language;
}

export const StudentsPage: React.FC<StudentsPageProps> = ({
  students,
  onRefreshData,
  currentLang,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [eligibilityFilter, setEligibilityFilter] = useState<'All' | 'Yes' | 'No'>('All');
  const [winnerFilter, setWinnerFilter] = useState<'All' | 'Yes' | 'No'>('All');

  // Modals state
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null);

  const [loadingAction, setLoadingAction] = useState(false);

  // Filter students logic
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        String(s.StudentID ?? '').toLowerCase().includes(query) ||
        String(s['Student Name'] ?? '').toLowerCase().includes(query) ||
        String(s.Phone ?? '').toLowerCase().includes(query);

      const matchesEligibility =
        eligibilityFilter === 'All' ||
        (eligibilityFilter === 'Yes' ? isYes(s.Eligible) : isNo(s.Eligible));
      const matchesWinner =
        winnerFilter === 'All' ||
        (winnerFilter === 'Yes' ? isYes(s.Winner) : isNo(s.Winner));

      return matchesSearch && matchesEligibility && matchesWinner;
    });
  }, [students, searchQuery, eligibilityFilter, winnerFilter]);

  const handleSaveStudent = async (studentData: Student): Promise<boolean> => {
    setLoadingAction(true);
    let res;
    if (editingStudent) {
      res = await api.updateStudent(studentData);
    } else {
      res = await api.addStudent(studentData);
    }
    setLoadingAction(false);

    if (res.success) {
      onRefreshData();
      return true;
    } else {
      alert(res.message || 'Error saving student');
      return false;
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingStudentId) return;
    setLoadingAction(true);
    const res = await api.deleteStudent(deletingStudentId);
    setLoadingAction(false);
    setDeletingStudentId(null);

    if (res.success) {
      onRefreshData();
    } else {
      alert(res.message || 'Error deleting student');
    }
  };

  const handleImportStudents = async (importedStudents: Student[]) => {
    await api.importStudents(importedStudents);
    onRefreshData();
  };

  const handleExportCsv = () => {
    if (students.length === 0) return;
    // Add UTF-8 BOM (\uFEFF) to guarantee Khmer script compatibility in Excel
    let csv = '\uFEFFStudentID,Student Name,Phone,Eligible,Winner\n';
    students.forEach((s) => {
      csv += `"${s.StudentID}","${s['Student Name']}","${s.Phone || ''}","${s.Eligible}","${s.Winner}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'students_database.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (students.length === 0) return;
    const excelData = students.map((s) => ({
      'StudentID': s.StudentID,
      'Student Name': s['Student Name'],
      'Phone': s.Phone || '',
      'Eligible': s.Eligible,
      'Winner': s.Winner,
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    ws['!cols'] = [
      { wch: 16 },
      { wch: 28 },
      { wch: 20 },
      { wch: 14 },
      { wch: 14 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, 'students_database.xlsx');
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-light text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <span>{getTranslation(currentLang, 'studentManagement')}</span>
          </h2>
          <p className="text-xs font-mono text-slate-500 mt-1 uppercase tracking-wider">
            Total Records: {students.length} • Eligible Pool: {students.filter((s) => isYes(s.Eligible)).length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Button 1: Refresh */}
          <button
            id="btn-refresh-students"
            onClick={() => onRefreshData()}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-sm transition-colors shadow-xs cursor-pointer"
            title={getTranslation(currentLang, 'refreshData')}
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Button 2: Export */}
          <button
            id="btn-export-students"
            onClick={handleExportExcel}
            className="px-3.5 py-2.5 bg-white hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-xs font-bold font-mono rounded-sm transition-colors flex items-center gap-1.5 shadow-xs uppercase tracking-wider cursor-pointer"
            title="Export Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">{getTranslation(currentLang, 'exportExcel')}</span>
          </button>

          {/* Button 3: Import Excel / CSV */}
          <button
            id="btn-import-students"
            onClick={() => setIsImportOpen(true)}
            className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white border border-slate-800 hover:border-slate-700 text-xs font-bold font-mono rounded-sm transition-all flex items-center gap-1.5 uppercase tracking-wider shadow-sm cursor-pointer"
            title={getTranslation(currentLang, 'importCsv')}
          >
            <Upload className="w-4 h-4 text-emerald-400" />
            <span>{getTranslation(currentLang, 'importCsv')}</span>
          </button>

          {/* Button 4: Add Student */}
          <button
            id="btn-add-student"
            onClick={() => {
              setEditingStudent(null);
              setIsAddEditOpen(true);
            }}
            className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold font-mono rounded-sm transition-all flex items-center gap-1.5 uppercase tracking-wider shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{getTranslation(currentLang, 'addStudent')}</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-sm border border-slate-200 flex flex-col md:flex-row gap-3">
        {/* Search input */}
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={getTranslation(currentLang, 'searchStudents')}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-sm text-xs font-mono focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>

        {/* Eligibility Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            value={eligibilityFilter}
            onChange={(e) => setEligibilityFilter(e.target.value as any)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-sm text-xs font-mono font-bold text-slate-700 focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">{getTranslation(currentLang, 'allEligibility')}</option>
            <option value="Yes">Eligible = Yes</option>
            <option value="No">Eligible = No</option>
          </select>

          {/* Winner Filter */}
          <select
            value={winnerFilter}
            onChange={(e) => setWinnerFilter(e.target.value as any)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-sm text-xs font-mono font-bold text-slate-700 focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">{getTranslation(currentLang, 'allWinnerStatus')}</option>
            <option value="Yes">Winner = Yes</option>
            <option value="No">Winner = No</option>
          </select>
        </div>
      </div>

      {/* Students Data Table */}
      <div className="bg-white rounded-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-700">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-widest border-b border-slate-200 text-[10px]">
              <tr>
                <th className="px-4 py-3.5 font-mono">StudentID</th>
                <th className="px-4 py-3.5">Student Name</th>
                <th className="px-4 py-3.5 font-mono">Phone</th>
                <th className="px-4 py-3.5">{getTranslation(currentLang, 'eligible')}</th>
                <th className="px-4 py-3.5">{getTranslation(currentLang, 'winnerStatus')}</th>
                <th className="px-4 py-3.5 text-right">{getTranslation(currentLang, 'actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400 font-mono">
                    No students found matching filters.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, index) => (
                  <tr key={student.StudentID ? `${student.StudentID}-${index}` : index} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                      {student.StudentID}
                    </td>

                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {student['Student Name']}
                    </td>

                    <td className="px-4 py-3.5 text-slate-600 font-mono">
                      {student.Phone || '-'}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-none text-[11px] font-mono font-bold uppercase tracking-wider ${
                          student.Eligible === 'Yes'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 ${student.Eligible === 'Yes' ? 'bg-emerald-600' : 'bg-rose-600'}`} />
                        <span>{student.Eligible}</span>
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-none text-[11px] font-mono font-bold uppercase tracking-wider ${
                          student.Winner === 'Yes'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {student.Winner === 'Yes' && <Trophy className="w-3 h-3 text-amber-600" />}
                        <span>{student.Winner === 'Yes' ? 'Winner (Yes)' : 'No'}</span>
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right space-x-1">
                      <button
                        onClick={() => {
                          setEditingStudent(student);
                          setIsAddEditOpen(true);
                        }}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-sm hover:bg-slate-100 transition-colors"
                        title={getTranslation(currentLang, 'edit')}
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => setDeletingStudentId(student.StudentID)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 rounded-sm hover:bg-slate-100 transition-colors"
                        title={getTranslation(currentLang, 'delete')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      <AddEditStudentModal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        onSave={handleSaveStudent}
        student={editingStudent}
        currentLang={currentLang}
      />

      {/* Import CSV Modal */}
      <ImportStudentsModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImport={handleImportStudents}
        existingStudentIds={students.map((s) => s.StudentID)}
        currentLang={currentLang}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={!!deletingStudentId}
        title={getTranslation(currentLang, 'confirmDeleteStudent')}
        message={`Student ID: ${deletingStudentId}`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingStudentId(null)}
        isDanger={true}
        currentLang={currentLang}
      />
    </div>
  );
};
