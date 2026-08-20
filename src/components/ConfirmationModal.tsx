import React from 'react';
import { Language } from '../types';
import { getTranslation } from '../translations';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDanger?: boolean;
  currentLang: Language;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  title,
  message,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
  isDanger = false,
  currentLang,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-sm max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 rounded-sm hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5 mb-4">
          <div
            className={`w-9 h-9 rounded-sm flex items-center justify-center shrink-0 ${
              isDanger ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-amber-50 text-amber-600 border border-amber-200'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 leading-snug">{title}</h3>
        </div>

        <p className="text-xs text-slate-600 mb-6 leading-relaxed font-mono">{message}</p>

        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono font-bold uppercase tracking-wider rounded-sm transition-colors"
          >
            {cancelText || getTranslation(currentLang, 'cancel')}
          </button>
          <button
            onClick={onConfirm}
            className={`px-5 py-2 text-white text-xs font-mono font-bold uppercase tracking-wider rounded-sm transition-all ${
              isDanger
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-indigo-500 hover:bg-indigo-600'
            }`}
          >
            {confirmText || getTranslation(currentLang, 'yes')}
          </button>
        </div>
      </div>
    </div>
  );
};
