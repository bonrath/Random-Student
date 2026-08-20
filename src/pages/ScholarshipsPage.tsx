import React, { useState } from 'react';
import { Scholarship, Language } from '../types';
import { getTranslation } from '../translations';
import { api } from '../services/api';
import { AddEditScholarshipModal } from '../components/AddEditScholarshipModal';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  Award,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Power,
  RefreshCw,
  Users,
} from 'lucide-react';

interface ScholarshipsPageProps {
  scholarships: Scholarship[];
  onRefreshData: () => void;
  currentLang: Language;
}

export const ScholarshipsPage: React.FC<ScholarshipsPageProps> = ({
  scholarships,
  onRefreshData,
  currentLang,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingScholarship, setEditingScholarship] = useState<Scholarship | null>(null);
  const [deletingSchId, setDeletingSchId] = useState<string | null>(null);

  const handleSaveScholarship = async (data: any): Promise<boolean> => {
    let res;
    if (editingScholarship) {
      res = await api.updateScholarship(data);
    } else {
      res = await api.createScholarship(data);
    }

    if (res.success) {
      onRefreshData();
      return true;
    } else {
      alert(res.message || 'Error saving scholarship');
      return false;
    }
  };

  const handleToggleStatus = async (sch: Scholarship) => {
    const nextStatus = sch.Status === 'Active' ? 'Inactive' : 'Active';
    const updated = { ...sch, Status: nextStatus as any };
    const res = await api.updateScholarship(updated);
    if (res.success) {
      onRefreshData();
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingSchId) return;
    const res = await api.deleteScholarship(deletingSchId);
    setDeletingSchId(null);
    if (res.success) {
      onRefreshData();
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-light text-slate-900 tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" />
            <span>{getTranslation(currentLang, 'scholarshipManagement')}</span>
          </h2>
          <p className="text-xs font-mono text-slate-500 mt-1 uppercase tracking-wider">
            CAMPAIGN CONFIGURATION • PRIZES & QUOTAS
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onRefreshData()}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-sm transition-colors shadow-xs"
            title={getTranslation(currentLang, 'refreshData')}
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              setEditingScholarship(null);
              setIsModalOpen(true);
            }}
            className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold font-mono rounded-sm transition-all flex items-center gap-1.5 uppercase tracking-wider shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{getTranslation(currentLang, 'newScholarship')}</span>
          </button>
        </div>
      </div>

      {/* Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {scholarships.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-sm border border-slate-200 font-mono text-xs">
            No scholarships found. Click "+ New Scholarship" to create one.
          </div>
        ) : (
          scholarships.map((sch, index) => (
            <div
              key={sch.ScholarshipID ? `${sch.ScholarshipID}-${index}` : index}
              className="bg-white rounded-sm border border-slate-200 p-5 transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 border border-indigo-200 uppercase tracking-wider">
                    {sch.ScholarshipID}
                  </span>

                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest rounded-none ${
                      sch.Status === 'Active'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : sch.Status === 'Completed'
                        ? 'bg-blue-50 text-blue-800 border border-blue-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {sch.Status}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  {sch['Scholarship Name']}
                </h3>

                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {sch.Description || 'No description provided.'}
                </p>
              </div>

              {/* Specs */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-sm border border-slate-200 text-xs font-mono">
                <div>
                  <span className="text-slate-400 font-bold block text-[9px] uppercase tracking-wider">
                    {getTranslation(currentLang, 'prize')}
                  </span>
                  <span className="font-bold text-emerald-700 text-xs">
                    {sch.Prize}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 font-bold block text-[9px] uppercase tracking-wider">
                    {getTranslation(currentLang, 'numberOfWinners')}
                  </span>
                  <span className="font-bold text-slate-900 text-xs">
                    {sch['Number of Winners']}
                  </span>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-mono">
                <button
                  onClick={() => handleToggleStatus(sch)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-sm text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    sch.Status === 'Active'
                      ? 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200'
                      : 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'
                  }`}
                >
                  <Power className="w-3 h-3" />
                  <span>
                    {sch.Status === 'Active'
                      ? getTranslation(currentLang, 'deactivate')
                      : getTranslation(currentLang, 'activate')}
                  </span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingScholarship(sch);
                      setIsModalOpen(true);
                    }}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-sm hover:bg-slate-100 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setDeletingSchId(sch.ScholarshipID)}
                    className="p-1.5 text-slate-500 hover:text-rose-600 rounded-sm hover:bg-slate-100 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Scholarship Modal */}
      <AddEditScholarshipModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveScholarship}
        scholarship={editingScholarship}
        currentLang={currentLang}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={!!deletingSchId}
        title={getTranslation(currentLang, 'confirmDeleteScholarship')}
        message={`Scholarship ID: ${deletingSchId}`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingSchId(null)}
        isDanger={true}
        currentLang={currentLang}
      />
    </div>
  );
};
