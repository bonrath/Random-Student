import React, { useState } from 'react';
import { Language } from '../types';
import { getTranslation } from '../translations';
import { api, getStoredApiUrl, setStoredApiUrl } from '../services/api';
import { Database, CheckCircle2, AlertTriangle, ArrowRight, Code, ExternalLink, X, Copy, Check } from 'lucide-react';

interface FirstRunSetupProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  onConnected: () => void;
  onOpenCodeGuide: () => void;
}

export const FirstRunSetup: React.FC<FirstRunSetupProps> = ({
  isOpen,
  onClose,
  currentLang,
  onConnected,
  onOpenCodeGuide,
}) => {
  const [url, setUrl] = useState(getStoredApiUrl());
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setStatusMessage({
        type: 'error',
        text: currentLang === 'km' ? 'សូមបញ្ចូល Google Apps Script Web App URL' : 'Please enter your Google Apps Script Web App URL',
      });
      return;
    }

    setLoading(true);
    setStatusMessage(null);

    const testRes = await api.testConnection(url.trim());
    setLoading(false);

    if (testRes.success) {
      setStoredApiUrl(url.trim());
      setStatusMessage({
        type: 'success',
        text: getTranslation(currentLang, 'connectionSuccess'),
      });
      setTimeout(() => {
        onConnected();
        onClose();
      }, 1000);
    } else {
      setStatusMessage({
        type: 'error',
        text: testRes.message || getTranslation(currentLang, 'connectionError'),
      });
    }
  };

  const handleUseDemo = () => {
    setStoredApiUrl('');
    onConnected();
    onClose();
  };

  const handleCopyShareLink = () => {
    if (!url.trim()) return;
    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${baseUrl}?api_url=${encodeURIComponent(url.trim())}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 lg:p-8 shadow-2xl border border-slate-100 relative overflow-hidden">
        {/* Background Decorative Gradient */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-500" />
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {getTranslation(currentLang, 'setupTitle')}
            </h2>
            <p className="text-xs text-slate-500">
              Google Sheets Backend Integration
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          {getTranslation(currentLang, 'setupSubtitle')}
        </p>

        <form onSubmit={handleConnect} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              {getTranslation(currentLang, 'apiUrl')}
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
              className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all font-mono"
            />
            <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
              <span>{getTranslation(currentLang, 'apiUrlHelp')}</span>
            </p>

            {url.trim() && (
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="mt-2.5 w-full py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border border-indigo-200 transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Auto-Connect Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Auto-Connect Link for Other Devices</span>
                  </>
                )}
              </button>
            )}
          </div>

          {statusMessage && (
            <div
              className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-200 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <span>{getTranslation(currentLang, 'connectButton')}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleUseDemo}
              className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm rounded-xl transition-colors"
            >
              {getTranslation(currentLang, 'useDemoMode')}
            </button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-500">Need the Apps Script code?</span>
          <button
            type="button"
            onClick={() => {
              onOpenCodeGuide();
              onClose();
            }}
            className="text-indigo-600 font-bold hover:underline flex items-center gap-1"
          >
            <Code className="w-3.5 h-3.5" />
            <span>Get Apps Script Code & Setup Guide</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
