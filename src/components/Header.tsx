import React, { useState, useEffect } from 'react';
import { Language } from '../types';
import { getTranslation } from '../translations';
import { Award, Globe, Link2, Menu, Maximize, Minimize, PanelLeftClose, PanelLeftOpen, ScanLine } from 'lucide-react';

interface HeaderProps {
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  isConnectedToSheets: boolean;
  onOpenSetup: () => void;
  onToggleMobileMenu: () => void;
  appName: string;
  isSidebarHidden: boolean;
  onToggleSidebar: () => void;
  onHideSidebar?: () => void;
  onOpenCouponChecker?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentLang,
  onLanguageChange,
  isConnectedToSheets,
  onOpenSetup,
  onToggleMobileMenu,
  appName,
  isSidebarHidden,
  onToggleSidebar,
  onHideSidebar,
  onOpenCouponChecker,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        if (onHideSidebar) onHideSidebar();
      }).catch((err) => {
        console.error("Error attempting to enable fullscreen:", err);
        if (onHideSidebar) onHideSidebar();
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch((err) => {
          console.error("Error attempting to exit fullscreen:", err);
        });
      }
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-6 sm:px-10 h-20 flex items-center justify-between transition-all">
      <div className="flex items-center justify-between w-full max-w-7xl mx-auto">
        {/* Left Branding */}
        <div className="flex items-center gap-4">
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-sm hover:bg-slate-100 transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 bg-indigo-500 rounded-sm flex items-center justify-center text-white font-bold text-xl shadow-xs">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">
                {appName || getTranslation(currentLang, 'appName')}
              </h1>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-widest hidden sm:block">
                {currentLang === 'km' ? 'ប្រព័ន្ធគ្រប់គ្រង និងចាប់ឆ្នោតអាហារូបករណ៍' : 'SCHOLARSHIP OPERATIONS • PLATFORM'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {/* Quick Check / Scan Coupon Top Header Button */}
          {onOpenCouponChecker && (
            <button
              onClick={onOpenCouponChecker}
              className="flex items-center gap-1.5 h-10 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-sm text-xs font-bold transition-all shadow-xs cursor-pointer"
              title={getTranslation(currentLang, 'checkCoupon')}
            >
              <ScanLine className="w-4 h-4 text-indigo-600" />
              <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-wider">
                {currentLang === 'km' ? 'ផ្ទៀងផ្ទាត់កូប៊ុន' : 'Check Coupon'}
              </span>
            </button>
          )}
          {/* Hide/Show Sidebar Button */}
          <button
            onClick={onToggleSidebar}
            className="flex items-center gap-1.5 h-10 px-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-sm text-xs font-semibold text-slate-700 transition-all"
            title={isSidebarHidden ? (currentLang === 'km' ? 'បង្ហាញ Sidebar' : 'Show Sidebar') : (currentLang === 'km' ? 'លាក់ Sidebar' : 'Hide Sidebar')}
          >
            {isSidebarHidden ? (
              <>
                <PanelLeftOpen className="w-4 h-4 text-indigo-600" />
                <span className="hidden md:inline font-mono text-[11px] uppercase tracking-wider">
                  {currentLang === 'km' ? 'បង្ហាញ Sidebar' : 'Show Sidebar'}
                </span>
              </>
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4 text-slate-600" />
                <span className="hidden md:inline font-mono text-[11px] uppercase tracking-wider">
                  {currentLang === 'km' ? 'លាក់ Sidebar' : 'Hide Sidebar'}
                </span>
              </>
            )}
          </button>

          {/* Full Screen Button */}
          <button
            onClick={toggleFullscreen}
            className="flex items-center gap-1.5 h-10 px-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-sm text-xs font-semibold text-slate-700 transition-all"
            title={isFullscreen ? 'ចេញពីពេញអេក្រង់ (Exit Full Screen)' : 'ពេញអេក្រង់ (Full Screen)'}
          >
            {isFullscreen ? (
              <>
                <Minimize className="w-4 h-4 text-slate-600" />
                <span className="hidden md:inline font-mono text-[11px] uppercase tracking-wider">
                  {currentLang === 'km' ? 'ចេញពីពេញអេក្រង់' : 'Exit Fullscreen'}
                </span>
              </>
            ) : (
              <>
                <Maximize className="w-4 h-4 text-indigo-600" />
                <span className="hidden md:inline font-mono text-[11px] uppercase tracking-wider">
                  {currentLang === 'km' ? 'ពេញអេក្រង់' : 'Fullscreen'}
                </span>
              </>
            )}
          </button>

          {/* Connection Status Button */}
          <button
            onClick={onOpenSetup}
            className={`hidden sm:flex items-center gap-2.5 h-10 px-4 bg-slate-100 border border-slate-200 rounded-sm text-xs font-semibold transition-all ${
              isConnectedToSheets
                ? 'text-slate-800 hover:bg-slate-200/70'
                : 'text-amber-800 hover:bg-amber-50 border-amber-300'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-none ${
                isConnectedToSheets ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
              }`}
            />
            <span className="font-mono uppercase tracking-wider text-[11px]">
              {isConnectedToSheets
                ? getTranslation(currentLang, 'connected')
                : getTranslation(currentLang, 'demoMode')}
            </span>
            <Link2 className="w-3.5 h-3.5 ml-0.5 opacity-60" />
          </button>

          {/* Language Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-sm border border-slate-200">
            <Globe className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1.5 hidden xs:block" />
            <button
              onClick={() => onLanguageChange('km')}
              className={`px-3 py-1 text-xs font-bold rounded-sm transition-all ${
                currentLang === 'km'
                  ? 'bg-slate-950 text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ខ្មែរ
            </button>
            <button
              onClick={() => onLanguageChange('en')}
              className={`px-3 py-1 text-xs font-bold rounded-sm transition-all ${
                currentLang === 'en'
                  ? 'bg-slate-950 text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
