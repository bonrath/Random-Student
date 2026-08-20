import React, { useState, useEffect } from 'react';
import { Scholarship, Language, ScholarshipStatus } from '../types';
import { getTranslation } from '../translations';
import { Award, DollarSign, Users, X } from 'lucide-react';

interface AddEditScholarshipModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (scholarship: Omit<Scholarship, 'ScholarshipID' | 'CreatedDate'> & { ScholarshipID?: string }) => Promise<boolean>;
  scholarship: Scholarship | null;
  currentLang: Language;
}

export const AddEditScholarshipModal: React.FC<AddEditScholarshipModalProps> = ({
  isOpen,
  onClose,
  onSave,
  scholarship,
  currentLang,
}) => {
  const [scholarshipName, setScholarshipName] = useState('');
  const [description, setDescription] = useState('');
  const [prize, setPrize] = useState('$50');
  const [numberOfWinners, setNumberOfWinners] = useState<number>(5);
  const [status, setStatus] = useState<ScholarshipStatus>('Active');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (scholarship) {
      setScholarshipName(String(scholarship['Scholarship Name'] ?? ''));
      setDescription(String(scholarship.Description ?? ''));
      setPrize(String(scholarship.Prize ?? '$50'));
      setNumberOfWinners(scholarship['Number of Winners'] || 1);
      setStatus(scholarship.Status || 'Active');
    } else {
      setScholarshipName('');
      setDescription('');
      setPrize('$50');
      setNumberOfWinners(5);
      setStatus('Active');
    }
    setLoading(false);
  }, [scholarship, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = String(scholarshipName ?? '').trim();
    if (!cleanName) return;

    setLoading(true);

    const payload = {
      ScholarshipID: scholarship?.ScholarshipID,
      'Scholarship Name': cleanName,
      Description: String(description ?? '').trim(),
      Prize: String(prize ?? '').trim() || '$0',
      'Number of Winners': Number(numberOfWinners) || 1,
      Status: status,
    };

    const success = await onSave(payload);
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
          {scholarship
            ? getTranslation(currentLang, 'editScholarshipTitle')
            : getTranslation(currentLang, 'addScholarshipTitle')}
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          {currentLang === 'km' ? 'កំណត់ព័ត៌មានលម្អិតនៃកម្មវិធីអាហារូបករណ៍' : 'Configure scholarship program details & limits'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {getTranslation(currentLang, 'scholarshipName')}
            </label>
            <input
              type="text"
              value={scholarshipName}
              onChange={(e) => setScholarshipName(e.target.value)}
              placeholder={currentLang === 'km' ? 'អាហារូបករណ៍ប្រចាំខែ' : 'e.g. Monthly Academic Scholarship'}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {getTranslation(currentLang, 'description')}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description..."
              rows={2}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {getTranslation(currentLang, 'prize')}
              </label>
              <input
                type="text"
                value={prize}
                onChange={(e) => setPrize(e.target.value)}
                placeholder="$50"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-emerald-700 focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {getTranslation(currentLang, 'numberOfWinners')}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={numberOfWinners}
                onChange={(e) => setNumberOfWinners(parseInt(e.target.value) || 1)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {getTranslation(currentLang, 'status')}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ScholarshipStatus)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            >
              <option value="Active">{getTranslation(currentLang, 'active')}</option>
              <option value="Inactive">{getTranslation(currentLang, 'inactive')}</option>
              <option value="Completed">{getTranslation(currentLang, 'completed')}</option>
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
              {loading ? getTranslation(currentLang, 'saving') : getTranslation(currentLang, 'saveScholarship')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
