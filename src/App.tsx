import React, { useState, useEffect, useCallback } from 'react';
import {
  ActivePage,
  Language,
  Student,
  Scholarship,
  Winner,
  DashboardStats,
  Settings,
} from './types';
import { api, getStoredApiUrl } from './services/api';
import { getTranslation } from './translations';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { FirstRunSetup } from './components/FirstRunSetup';
import { CouponCheckerModal } from './components/CouponCheckerModal';
import { DashboardPage } from './pages/DashboardPage';
import { DrawPage } from './pages/DrawPage';
import { DrawResultsPage } from './pages/DrawResultsPage';
import { StudentsPage } from './pages/StudentsPage';
import { ScholarshipsPage } from './pages/ScholarshipsPage';
import { WinnersPage } from './pages/WinnersPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [currentLang, setCurrentLang] = useState<Language>(() => {
    const saved = localStorage.getItem('app_language');
    if (saved === 'km' || saved === 'en') return saved as Language;
    return 'km';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [isCouponCheckerOpen, setIsCouponCheckerOpen] = useState(false);
  const [isSidebarHidden, setIsSidebarHidden] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  // Core Data State - pre-populated from local cache for instant 0ms rendering
  const [students, setStudents] = useState<Student[]>(() => api.getLocalAllData().students);
  const [scholarships, setScholarships] = useState<Scholarship[]>(() => api.getLocalAllData().scholarships);
  const [winners, setWinners] = useState<Winner[]>(() => api.getLocalAllData().winners);
  const [stats, setStats] = useState<DashboardStats | null>(() => api.getLocalAllData().stats);
  const [settings, setSettings] = useState<Settings>(() => api.getLocalAllData().settings);

  // Recent Completed Draw Results State
  const [completedSchResults, setCompletedSchResults] = useState<{
    scholarship: Scholarship | null;
    winners: Winner[];
  }>({ scholarship: null, winners: [] });

  const loadAllData = useCallback(async (forceFetch = false) => {
    const url = getStoredApiUrl();
    setIsConnected(!!url);

    // 1. Immediately display local state in 0ms (no blocking waiting for network)
    const local = api.getLocalAllData();
    setStudents(local.students);
    setScholarships(local.scholarships);
    setWinners(local.winners);
    setStats(local.stats);
    setSettings(local.settings);

    // 2. Fetch fresh data from Firebase / Google Sheets
    if (forceFetch) {
      try {
        const res = await api.getAllData(true);
        if (res.success && res.data) {
          setStudents(res.data.students);
          setScholarships(res.data.scholarships);
          setWinners(res.data.winners);
          setStats(res.data.stats);
          if (res.data.settings) {
            setSettings(res.data.settings);
            if (!localStorage.getItem('app_language') && res.data.settings.DefaultLanguage) {
              const defaultL = res.data.settings.DefaultLanguage;
              if (defaultL === 'km' || defaultL === 'en') {
                setCurrentLang(defaultL);
              }
            }
          }
        }
      } catch (e) {
        console.warn('Background sync error:', e);
      }
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadAllData(true);
  }, [loadAllData]);

  // Real-time Firestore Multi-Client / Multi-Device Synchronization
  useEffect(() => {
    const unsubscribe = api.subscribeToRealtimeFirestore((data) => {
      if (data.students && data.students.length > 0) {
        setStudents(data.students);
      }
      if (data.scholarships && data.scholarships.length > 0) {
        setScholarships(data.scholarships);
      }
      if (data.winners) {
        setWinners(data.winners);
      }
      if (data.settings) {
        setSettings((prev) => ({ ...prev, ...data.settings }));
      }
      // Recompute stats
      const fresh = api.getLocalAllData();
      setStats(fresh.stats);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Instantly sync when actions happen on other tabs on the same device
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel('rsss_sync_channel');
    bc.onmessage = () => {
      // Reload local data instantly
      const local = api.getLocalAllData();
      setStudents(local.students);
      setScholarships(local.scholarships);
      setWinners(local.winners);
      setStats(local.stats);
      setSettings(local.settings);
    };
    return () => {
      bc.close();
    };
  }, []);

  // Smooth background sync every 8 seconds & on window focus
  useEffect(() => {
    const url = getStoredApiUrl();
    if (!url) return;

    const syncInterval = setInterval(() => {
      loadAllData(true);
    }, 8000);

    const handleFocus = () => {
      loadAllData(true);
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      clearInterval(syncInterval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [loadAllData]);

  useEffect(() => {
    document.documentElement.lang = currentLang;
  }, [currentLang]);

  const handleLanguageChange = (lang: Language) => {
    setCurrentLang(lang);
    localStorage.setItem('app_language', lang);
  };

  const handleDrawCompleted = (scholarshipId: string, campaignWinners: Winner[]) => {
    const sch = scholarships.find((s) => s.ScholarshipID === scholarshipId) || null;
    setCompletedSchResults({ scholarship: sch, winners: campaignWinners });
    setActivePage('drawResults');
    loadAllData();
  };

  const handleOpenCodeGuideFromSetup = () => {
    setActivePage('settings');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col antialiased selection:bg-indigo-500 selection:text-white">
      {/* App Header */}
      <Header
        currentLang={currentLang}
        onLanguageChange={handleLanguageChange}
        isConnectedToSheets={isConnected}
        onOpenSetup={() => setIsSetupOpen(true)}
        onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
        appName={settings.ApplicationName}
        isSidebarHidden={isSidebarHidden}
        onToggleSidebar={() => setIsSidebarHidden((prev) => !prev)}
        onHideSidebar={() => setIsSidebarHidden(true)}
        onOpenCouponChecker={() => setIsCouponCheckerOpen(true)}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Navigation Sidebar */}
        <Sidebar
          activePage={activePage}
          onSelectPage={setActivePage}
          currentLang={currentLang}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          isConnectedToSheets={isConnected}
          onOpenSetup={() => setIsSetupOpen(true)}
          isSidebarHidden={isSidebarHidden}
        />

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              stats={stats}
              recentWinners={winners}
              scholarships={scholarships}
              onNavigate={setActivePage}
              currentLang={currentLang}
            />
          )}

          {activePage === 'draw' && (
            <DrawPage
              scholarships={scholarships}
              students={students}
              winners={winners}
              onDrawCompleted={handleDrawCompleted}
              currentLang={currentLang}
              settings={settings}
              onRefreshData={() => loadAllData(true)}
            />
          )}

          {activePage === 'drawResults' && (
            <DrawResultsPage
              scholarship={completedSchResults.scholarship}
              winners={completedSchResults.winners}
              onNavigate={setActivePage}
              currentLang={currentLang}
            />
          )}

          {activePage === 'students' && (
            <StudentsPage
              students={students}
              onRefreshData={loadAllData}
              currentLang={currentLang}
            />
          )}

          {activePage === 'scholarships' && (
            <ScholarshipsPage
              scholarships={scholarships}
              onRefreshData={loadAllData}
              currentLang={currentLang}
            />
          )}

          {activePage === 'winners' && (
            <WinnersPage
              winners={winners}
              scholarships={scholarships}
              onRefreshData={loadAllData}
              currentLang={currentLang}
            />
          )}

          {activePage === 'reports' && (
            <ReportsPage currentLang={currentLang} />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              settings={settings}
              onUpdateSettings={(updated) => {
                setSettings((prev) => ({ ...prev, ...updated }));
                if (updated.DefaultLanguage) setCurrentLang(updated.DefaultLanguage);
                loadAllData();
              }}
              currentLang={currentLang}
            />
          )}
        </main>
      </div>

      {/* First Run / Setup Modal */}
      <FirstRunSetup
        isOpen={isSetupOpen}
        onClose={() => setIsSetupOpen(false)}
        currentLang={currentLang}
        onConnected={loadAllData}
        onOpenCodeGuide={handleOpenCodeGuideFromSetup}
      />

      {/* Global Coupon & Reward Pickup Checker Modal */}
      <CouponCheckerModal
        isOpen={isCouponCheckerOpen}
        onClose={() => setIsCouponCheckerOpen(false)}
        winners={winners}
        scholarships={scholarships}
        currentLang={currentLang}
        onWinnerClaimUpdated={() => loadAllData()}
      />
    </div>
  );
}
