import React, { useState } from 'react';
import { Settings, Language } from '../types';
import { getTranslation } from '../translations';
import { api, getStoredApiUrl, setStoredApiUrl } from '../services/api';
import { APPS_SCRIPT_CODE, DEPLOYMENT_STEPS } from '../services/appsScriptCode';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  Settings as SettingsIcon,
  Database,
  Code,
  Copy,
  Check,
  Save,
  Volume2,
  Sparkles,
  Globe,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Flame,
  CloudUpload,
  RefreshCw,
} from 'lucide-react';

interface SettingsPageProps {
  settings: Settings;
  onUpdateSettings: (newSettings: Partial<Settings>) => void;
  currentLang: Language;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  currentLang,
}) => {
  const [appName, setAppName] = useState(settings.ApplicationName);
  const [defaultLang, setDefaultLang] = useState<Language>(settings.DefaultLanguage);
  const [duration, setDuration] = useState(settings.AnimationDuration || 5);
  const [enableSound, setEnableSound] = useState(settings.EnableSound === 'Yes');
  const [enableConfetti, setEnableConfetti] = useState(settings.EnableConfetti === 'Yes');
  const [apiUrl, setApiUrl] = useState(getStoredApiUrl());

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connMsg, setConnMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [testingFirebase, setTestingFirebase] = useState(false);
  const [syncingFirebase, setSyncingFirebase] = useState(false);
  const [firebaseMsg, setFirebaseMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [copiedCode, setCopiedCode] = useState(false);
  const [activeTab, setActiveTab] = useState<'settings' | 'guide'>('settings');

  const handleTestFirebase = async () => {
    setTestingFirebase(true);
    setFirebaseMsg(null);
    try {
      const ok = await api.testFirestoreConnection();
      setTestingFirebase(false);
      if (ok) {
        setFirebaseMsg({
          type: 'success',
          text: 'Firebase Firestore connected successfully! Cloud sync is active.',
        });
      } else {
        setFirebaseMsg({
          type: 'error',
          text: 'Firebase connection check failed. Using local storage fallback.',
        });
      }
    } catch (e: any) {
      setTestingFirebase(false);
      setFirebaseMsg({
        type: 'error',
        text: e.message || 'Firebase connection check failed',
      });
    }
  };

  const handleSyncFirebase = async () => {
    setSyncingFirebase(true);
    setFirebaseMsg(null);
    try {
      const res = await api.syncAllToFirestore();
      setSyncingFirebase(false);
      setFirebaseMsg({
        type: res.success ? 'success' : 'error',
        text: res.message || (res.success ? 'Synced to Firebase Firestore!' : 'Sync failed'),
      });
    } catch (e: any) {
      setSyncingFirebase(false);
      setFirebaseMsg({
        type: 'error',
        text: e.message || 'Sync failed',
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setConnMsg(null);

    setStoredApiUrl(apiUrl.trim());

    const updated: Partial<Settings> = {
      ApplicationName: appName,
      DefaultLanguage: defaultLang,
      AnimationDuration: Number(duration) || 5,
      EnableSound: enableSound ? 'Yes' : 'No',
      EnableConfetti: enableConfetti ? 'Yes' : 'No',
      ApiUrl: apiUrl.trim(),
    };

    await api.updateSettings(updated);
    onUpdateSettings(updated);
    setSaving(false);

    setConnMsg({
      type: 'success',
      text: getTranslation(currentLang, 'saveSuccess'),
    });
  };

  const handleTestConnection = async () => {
    if (!apiUrl.trim()) {
      setConnMsg({
        type: 'error',
        text: 'Please enter your Google Apps Script Web App URL first',
      });
      return;
    }

    setTesting(true);
    setConnMsg(null);

    const res = await api.testConnection(apiUrl.trim());
    setTesting(false);

    if (res.success) {
      setConnMsg({
        type: 'success',
        text: getTranslation(currentLang, 'connectionSuccess'),
      });
    } else {
      setConnMsg({
        type: 'error',
        text: res.message || getTranslation(currentLang, 'connectionError'),
      });
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_CODE);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-16">
      {/* Top Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-light text-slate-900 tracking-tight flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-indigo-600" />
            <span>{getTranslation(currentLang, 'settingsTitle')}</span>
          </h2>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-sm border border-slate-200">
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-1.5 text-xs font-mono font-bold uppercase tracking-wider rounded-sm transition-all ${
              activeTab === 'settings'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            System Settings
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`px-4 py-1.5 text-xs font-mono font-bold uppercase tracking-wider rounded-sm transition-all ${
              activeTab === 'guide'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Apps Script Setup
          </button>
        </div>
      </div>

      {activeTab === 'settings' ? (
        <div className="space-y-6">
          {/* Firebase Firestore Cloud Card */}
          <div className="bg-white p-6 sm:p-8 rounded-sm border border-amber-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-500 fill-amber-500" />
                <span>Firebase Firestore Cloud Database</span>
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-sm text-[11px] font-mono font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Connected
              </span>
            </div>

            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Your scholarship database is connected to <strong>Firebase Firestore</strong> for real-time cloud data synchronization and automatic persistence across all devices.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-sm text-xs font-mono">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase">Project ID</span>
                <span className="text-slate-800 font-bold break-all">{firebaseConfig.projectId}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase">Database ID</span>
                <span className="text-slate-800 font-bold break-all">{firebaseConfig.firestoreDatabaseId}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={testingFirebase}
                onClick={handleTestFirebase}
                className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-mono font-bold rounded-sm uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${testingFirebase ? 'animate-spin' : ''}`} />
                <span>{testingFirebase ? 'Checking...' : 'Test Connection'}</span>
              </button>

              <button
                type="button"
                disabled={syncingFirebase}
                onClick={handleSyncFirebase}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-mono font-bold rounded-sm uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <CloudUpload className={`w-3.5 h-3.5 ${syncingFirebase ? 'animate-bounce' : ''}`} />
                <span>{syncingFirebase ? 'Syncing...' : 'Sync Local Data to Cloud'}</span>
              </button>
            </div>

            {firebaseMsg && (
              <div
                className={`p-3 rounded-sm text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 ${
                  firebaseMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {firebaseMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{firebaseMsg.text}</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSave} className="space-y-6">
          {/* Connection Settings Card */}
          <div className="bg-white p-6 sm:p-8 rounded-sm border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-600" />
              <span>Google Sheets Database Connection</span>
            </h3>

            <div>
              <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wider mb-2">
                {getTranslation(currentLang, 'apiUrl')}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-sm text-xs font-mono focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                />
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestConnection}
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs rounded-sm transition-colors shrink-0 uppercase tracking-wider"
                >
                  {testing ? 'Testing...' : getTranslation(currentLang, 'testConnection')}
                </button>
              </div>
            </div>

            {connMsg && (
              <div
                className={`p-3.5 rounded-sm text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 ${
                  connMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {connMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{connMsg.text}</span>
              </div>
            )}
          </div>

          {/* Preferences Card */}
          <div className="bg-white p-6 sm:p-8 rounded-sm border border-slate-200 space-y-6">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>General Application Preferences</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wider mb-2">
                  {getTranslation(currentLang, 'applicationName')}
                </label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-sm text-sm font-semibold focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <span>{getTranslation(currentLang, 'defaultLanguage')}</span>
                </label>
                <select
                  value={defaultLang}
                  onChange={(e) => setDefaultLang(e.target.value as Language)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-sm text-sm font-semibold focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="km">ខ្មែរ (Khmer - Default)</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{getTranslation(currentLang, 'animationDuration')}</span>
                </label>
                <input
                  type="number"
                  min={2}
                  max={15}
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value) || 5)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-sm text-sm font-mono font-bold focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-4 pt-2">
                <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-sm border border-slate-200 cursor-pointer">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-indigo-600" />
                    <span>{getTranslation(currentLang, 'enableSound')}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={enableSound}
                    onChange={(e) => setEnableSound(e.target.checked)}
                    className="w-5 h-5 text-indigo-600 rounded-sm focus:ring-indigo-500"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-sm border border-slate-200 cursor-pointer">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>{getTranslation(currentLang, 'enableConfetti')}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={enableConfetti}
                    onChange={(e) => setEnableConfetti(e.target.checked)}
                    className="w-5 h-5 text-indigo-600 rounded-sm focus:ring-indigo-500"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-sm shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : getTranslation(currentLang, 'saveSettings')}</span>
            </button>
          </div>
        </form>
      </div>
      ) : (
        /* Google Apps Script Code & Deployment Guide Tab */
        <div className="space-y-6">
          {/* Instructions Card */}
          <div className="bg-white p-6 sm:p-8 rounded-sm border border-slate-200 space-y-6">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Code className="w-5 h-5 text-indigo-600" />
              <span>{getTranslation(currentLang, 'deploymentInstructions')}</span>
            </h3>

            <div className="grid grid-cols-1 gap-4">
              {DEPLOYMENT_STEPS.map((step) => (
                <div
                  key={step.step}
                  className="p-4 rounded-sm bg-slate-50 border border-slate-200 flex items-start gap-3.5"
                >
                  <div className="w-7 h-7 rounded-sm bg-slate-900 text-white font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    {step.step}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{step.title}</h4>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Copyable Code.gs Box */}
          <div className="bg-slate-950 rounded-sm border border-slate-800 p-6 text-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-indigo-400 uppercase tracking-wider">
                <Code className="w-4 h-4" />
                <span>Code.gs (Google Apps Script Backend)</span>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-mono font-bold text-xs rounded-sm transition-all flex items-center gap-2 uppercase tracking-wider"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>{getTranslation(currentLang, 'copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>{getTranslation(currentLang, 'copyCode')}</span>
                  </>
                )}
              </button>
            </div>

            <pre className="text-[11px] font-mono text-slate-300 bg-slate-900 p-4 rounded-sm overflow-x-auto max-h-96 leading-relaxed border border-slate-800">
              {APPS_SCRIPT_CODE}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
