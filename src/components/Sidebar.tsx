import React from 'react';
import { ActivePage, Language } from '../types';
import { getTranslation } from '../translations';
import {
  LayoutDashboard,
  Dices,
  GraduationCap,
  Award,
  Trophy,
  FileText,
  Settings as SettingsIcon,
  X,
  Database,
} from 'lucide-react';

interface SidebarProps {
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  currentLang: Language;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  isConnectedToSheets: boolean;
  onOpenSetup: () => void;
  isSidebarHidden?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  currentLang,
  mobileOpen,
  onCloseMobile,
  isConnectedToSheets,
  onOpenSetup,
  isSidebarHidden = false,
}) => {
  const menuItems: { id: ActivePage; labelKey: keyof typeof import('../translations').translations['en']; icon: any; highlight?: boolean }[] = [
    { id: 'dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
    { id: 'draw', labelKey: 'randomDraw', icon: Dices, highlight: true },
    { id: 'students', labelKey: 'students', icon: GraduationCap },
    { id: 'scholarships', labelKey: 'scholarships', icon: Award },
    { id: 'winners', labelKey: 'winners', icon: Trophy },
    { id: 'reports', labelKey: 'reports', icon: FileText },
    { id: 'settings', labelKey: 'settings', icon: SettingsIcon },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-300 w-64 p-5 border-r border-slate-800">
      {/* Mobile Close Header */}
      <div className="flex items-center justify-between lg:hidden mb-6 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-500 rounded-sm flex items-center justify-center text-white font-bold text-base">
            M
          </div>
          <span className="font-bold text-white text-sm tracking-tight uppercase">
            {getTranslation(currentLang, 'appName')}
          </span>
        </div>
        <button
          onClick={onCloseMobile}
          className="p-1.5 text-slate-400 hover:text-white rounded-sm hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav Header Eyebrow */}
      <div className="hidden lg:block px-3 mb-4">
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
          NAVIGATION
        </span>
      </div>

      {/* Primary Menu */}
      <nav className="flex-1 space-y-1 pt-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectPage(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-sm font-semibold text-xs tracking-wide transition-all ${
                isActive
                  ? 'bg-indigo-500 text-white shadow-xs'
                  : item.highlight
                  ? 'bg-slate-900 text-amber-300 border border-amber-500/30 hover:bg-slate-800 hover:text-amber-200'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : item.highlight ? 'text-amber-400' : 'text-slate-400'}`} />
              <span className="uppercase tracking-wider text-[11px] font-bold">{getTranslation(currentLang, item.labelKey)}</span>
              {item.highlight && !isActive && (
                <span className="ml-auto flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-none bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-none h-2 w-2 bg-amber-500"></span>
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Database Connection Footer Card */}
      <div className="pt-4 border-t border-slate-800/80 mt-auto">
        <button
          onClick={() => {
            onOpenSetup();
            onCloseMobile();
          }}
          className="w-full bg-slate-900 hover:bg-slate-800/90 border border-slate-800 rounded-sm p-3.5 text-left transition-all group"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <Database className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
              {isConnectedToSheets
                ? getTranslation(currentLang, 'connected')
                : getTranslation(currentLang, 'demoMode')}
            </span>
            <span className={`ml-auto w-2 h-2 rounded-none ${isConnectedToSheets ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          </div>
          <p className="text-[10px] text-slate-500 leading-normal font-mono">
            {isConnectedToSheets
              ? 'Google Sheets API Active'
              : 'Click to connect Sheets'}
          </p>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      {!isSidebarHidden && (
        <aside className="hidden lg:block shrink-0 sticky top-[61px] h-[calc(100vh-61px)]">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Mobile Sliding Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:hidden transform transition-transform duration-300 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};
