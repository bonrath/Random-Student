import React, { useState, useEffect } from 'react';
import { Student, Language } from '../types';
import { getTranslation } from '../translations';
import { User, Phone, CheckCircle, X, ShieldAlert } from 'lucide-react';

interface AddEditStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (student: Student) => Promise<boolean>;
  student: Student | null; // null for Add, student object for Edit
  currentLang: Language;
}

export const AddEditStudentModal: React.FC<AddEditStudentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  student,
  currentLang,
}) => {
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [eligible, setEligible] = useState<'Yes' | 'No'>('Yes');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (student) {
      setStudentId(String(student.StudentID ?? ''));
      setStudentName(String(student['Student Name'] ?? ''));
      setPhone(String(student.Phone ?? ''));
      setEligible(student.Eligible || 'Yes');
    } else {
      setStudentId(`ST${String(Math.floor(Math.random() * 900) + 100)}`);
      setStudentName('');
      setPhone('');
      setEligible('Yes');
    }
    setErrorMsg('');
  }, [student, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanStudentId = String(studentId ?? '').trim();
    const cleanStudentName = String(studentName ?? '').trim();
    const cleanPhone = String(phone ?? '').trim();

    if (!cleanStudentId || !cleanStudentName) {
      setErrorMsg(getTranslation(currentLang, 'requiredFields'));
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const newStudentObj: Student = {
      StudentID: cleanStudentId,
      'Student Name': cleanStudentName,
      Phone: cleanPhone,
      Eligible: eligible,
      Winner: student ? student.Winner : 'No',
    };

    const success = await onSave(newStudentObj);
    setLoading(false);

    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-bold text-slate-900 mb-1">
          {student
            ? getTranslation(currentLang, 'editStudentTitle')
            : getTranslation(currentLang, 'addStudentTitle')}
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          {currentLang === 'km' ? 'សូមបញ្ចូលព័ត៌មានលម្អិតរបស់សិស្ស' : 'Enter student details for scholarship draw eligibility'}
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-xl flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {getTranslation(currentLang, 'studentIdReq')}
            </label>
            <div className="relative">
              <input
                type="text"
                disabled={!!student} // ID locked during edit
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="ST001"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:bg-white disabled:opacity-60"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {getTranslation(currentLang, 'studentNameReq')}
            </label>
            <div className="relative">
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder={currentLang === 'km' ? 'ឧ. សុខា' : 'e.g. Sokha'}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {getTranslation(currentLang, 'phoneOpt')}
            </label>
            <div className="relative">
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="088123456"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {getTranslation(currentLang, 'eligibleSelect')}
            </label>
            <select
              value={eligible}
              onChange={(e) => setEligible(e.target.value as 'Yes' | 'No')}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            >
              <option value="Yes">{getTranslation(currentLang, 'yes')} (Eligible / មានសិទ្ធិ)</option>
              <option value="No">{getTranslation(currentLang, 'no')} (Not Eligible / គ្មានសិទ្ធិ)</option>
            </select>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              {getTranslation(currentLang, 'cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-200 transition-all disabled:opacity-60"
            >
              {loading ? getTranslation(currentLang, 'saving') : getTranslation(currentLang, 'saveStudent')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
