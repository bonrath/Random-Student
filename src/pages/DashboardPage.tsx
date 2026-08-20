import React, { useState } from 'react';
import { DashboardStats, Winner, Scholarship, Language, ActivePage } from '../types';
import { getTranslation } from '../translations';
import { CouponModal } from '../components/CouponModal';
import {
  Users,
  UserCheck,
  Trophy,
  UserMinus,
  Award,
  Dices,
  UserPlus,
  PlusCircle,
  ArrowRight,
  Sparkles,
  Calendar,
  Ticket,
  ScanLine,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface DashboardPageProps {
  stats: DashboardStats | null;
  recentWinners: Winner[];
  scholarships: Scholarship[];
  onNavigate: (page: ActivePage) => void;
  currentLang: Language;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  stats,
  recentWinners,
  scholarships,
  onNavigate,
  currentLang,
}) => {
  const [selectedWinnerForCoupon, setSelectedWinnerForCoupon] = useState<Winner | null>(null);
  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Operations Header Banner */}
      <div className="relative overflow-hidden bg-slate-900 border border-slate-800 p-8 text-white rounded-sm">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-800 border border-slate-700 text-indigo-300 font-mono text-[11px] uppercase tracking-widest">
              <span className="w-2 h-2 rounded-none bg-indigo-500" />
              <span>{currentLang === 'km' ? 'ប្រព័ន្ធចាប់ឆ្នោតអាហារូបករណ៍' : 'SCHOLARSHIP OPERATIONS • CONTROL NODE'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-light tracking-tight text-white">
              {getTranslation(currentLang, 'dashboard')}
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm max-w-xl font-normal leading-relaxed">
              {currentLang === 'km'
                ? 'គ្រប់គ្រងការចាប់ឆ្នោតអាហារូបករណ៍សិស្សយ៉ាងមានតម្លាភាព តាមរយៈ Google Sheets'
                : 'Real-time transparent scholarship allocation and automated student record synchronization.'}
            </p>
          </div>

          <button
            onClick={() => onNavigate('draw')}
            className="shrink-0 bg-indigo-500 hover:bg-indigo-600 text-white font-bold px-6 py-3.5 rounded-sm transition-all flex items-center gap-2.5 text-xs uppercase tracking-wider shadow-sm"
          >
            <Dices className="w-4 h-4 text-white" />
            <span>{getTranslation(currentLang, 'startNewDraw')}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Students */}
        <div className="bg-white p-6 border border-slate-200 rounded-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-widest">
              {getTranslation(currentLang, 'totalStudents')}
            </span>
            <span className="w-2 h-2 bg-indigo-500 rounded-none" />
          </div>
          <div className="text-3xl sm:text-4xl font-light text-slate-900 font-mono tracking-tight">
            {(stats?.totalStudents ?? 0).toLocaleString()}
          </div>
        </div>

        {/* Eligible Students */}
        <div className="bg-white p-6 border border-slate-200 rounded-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-widest">
              {getTranslation(currentLang, 'eligibleStudents')}
            </span>
            <span className="w-2 h-2 bg-emerald-500 rounded-none" />
          </div>
          <div className="text-3xl sm:text-4xl font-light text-emerald-700 font-mono tracking-tight">
            {(stats?.eligibleStudents ?? 0).toLocaleString()}
          </div>
        </div>

        {/* Total Winners */}
        <div className="bg-white p-6 border border-slate-200 rounded-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-widest">
              {getTranslation(currentLang, 'totalWinnersCount')}
            </span>
            <span className="w-2 h-2 bg-amber-500 rounded-none" />
          </div>
          <div className="text-3xl sm:text-4xl font-light text-amber-600 font-mono tracking-tight">
            {(stats?.totalWinners ?? 0).toLocaleString()}
          </div>
        </div>

        {/* Remaining Eligible */}
        <div className="bg-white p-6 border border-slate-200 rounded-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-widest">
              {getTranslation(currentLang, 'remainingEligible')}
            </span>
            <span className="w-2 h-2 bg-purple-500 rounded-none" />
          </div>
          <div className="text-3xl sm:text-4xl font-light text-purple-700 font-mono tracking-tight">
            {(stats?.remainingEligible ?? 0).toLocaleString()}
          </div>
        </div>

        {/* Active Scholarships */}
        <div className="col-span-2 lg:col-span-1 bg-white p-6 border border-slate-200 rounded-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-widest">
              {getTranslation(currentLang, 'activeScholarships')}
            </span>
            <span className="w-2 h-2 bg-blue-500 rounded-none" />
          </div>
          <div className="text-3xl sm:text-4xl font-light text-blue-700 font-mono tracking-tight">
            {stats?.activeScholarships ?? 0}
          </div>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
          {getTranslation(currentLang, 'quickActions')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          <button
            onClick={() => onNavigate('draw')}
            className="p-4 sm:p-5 bg-white border border-slate-200 hover:border-indigo-500 rounded-sm flex items-center gap-3 transition-all text-left group cursor-pointer"
          >
            <div className="w-9 h-9 bg-slate-900 text-white flex items-center justify-center shrink-0 rounded-sm">
              <Dices className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 block leading-tight uppercase tracking-wider">
                {getTranslation(currentLang, 'startNewDraw')}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Random Selection</span>
            </div>
          </button>

          <button
            onClick={() => onNavigate('winners')}
            className="p-4 sm:p-5 bg-indigo-50/70 border border-indigo-200 hover:border-indigo-500 rounded-sm flex items-center gap-3 transition-all text-left group cursor-pointer"
          >
            <div className="w-9 h-9 bg-indigo-600 text-white flex items-center justify-center shrink-0 rounded-sm">
              <ScanLine className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="text-xs font-bold text-indigo-950 block leading-tight uppercase tracking-wider">
                {getTranslation(currentLang, 'checkCoupon')}
              </span>
              <span className="text-[10px] text-indigo-600 font-mono">Verify Pickup</span>
            </div>
          </button>

          <button
            onClick={() => onNavigate('students')}
            className="p-4 sm:p-5 bg-white border border-slate-200 hover:border-indigo-500 rounded-sm flex items-center gap-3 transition-all text-left group cursor-pointer"
          >
            <div className="w-9 h-9 bg-slate-900 text-white flex items-center justify-center shrink-0 rounded-sm">
              <UserPlus className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 block leading-tight uppercase tracking-wider">
                {getTranslation(currentLang, 'addNewStudent')}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Add / Import</span>
            </div>
          </button>

          <button
            onClick={() => onNavigate('scholarships')}
            className="p-4 sm:p-5 bg-white border border-slate-200 hover:border-indigo-500 rounded-sm flex items-center gap-3 transition-all text-left group cursor-pointer"
          >
            <div className="w-9 h-9 bg-slate-900 text-white flex items-center justify-center shrink-0 rounded-sm">
              <PlusCircle className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 block leading-tight uppercase tracking-wider">
                {getTranslation(currentLang, 'createScholarshipBtn')}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Campaign Config</span>
            </div>
          </button>

          <button
            onClick={() => onNavigate('winners')}
            className="p-4 sm:p-5 bg-white border border-slate-200 hover:border-indigo-500 rounded-sm flex items-center gap-3 transition-all text-left group cursor-pointer"
          >
            <div className="w-9 h-9 bg-slate-900 text-white flex items-center justify-center shrink-0 rounded-sm">
              <Trophy className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 block leading-tight uppercase tracking-wider">
                {getTranslation(currentLang, 'viewAllWinners')}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Winner History</span>
            </div>
          </button>
        </div>
      </div>

      {/* Grid: Recent Winners & Active Campaigns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Winners Card */}
        <div className="bg-white border border-slate-200 rounded-sm p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>{getTranslation(currentLang, 'recentWinners')}</span>
              </h3>
              <button
                onClick={() => onNavigate('winners')}
                className="text-xs font-bold font-mono uppercase tracking-wider text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentWinners.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs font-mono">
                {getTranslation(currentLang, 'noRecentWinners')}
              </div>
            ) : (
              <div className="space-y-3">
                {recentWinners.slice(0, 4).map((winner, index) => (
                  <div
                    key={winner.DrawID ? `${winner.DrawID}-${index}` : `winner-${index}`}
                    className="p-4 rounded-sm bg-slate-50 border border-slate-100 flex items-center justify-between transition-colors hover:bg-slate-100/80"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-8 h-8 rounded-sm bg-amber-500 text-white flex items-center justify-center font-bold text-xs">
                        🏆
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                          <span>{winner['Student Name']}</span>
                          {winner.Claimed === 'Yes' ? (
                            <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold rounded-xs flex items-center gap-0.5">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              <span>CLAIMED</span>
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 text-[10px] font-mono font-bold rounded-xs flex items-center gap-0.5">
                              <AlertCircle className="w-2.5 h-2.5" />
                              <span>PENDING</span>
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">
                          ID: {winner.StudentID} • {winner['Scholarship Name']}
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex flex-col items-end gap-1">
                      <span className="inline-block px-2.5 py-0.5 bg-amber-50 text-amber-800 font-mono font-bold text-xs border border-amber-200">
                        {winner.Prize}
                      </span>
                      <button
                        onClick={() => setSelectedWinnerForCoupon(winner)}
                        className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-[10px] font-mono border border-slate-800 rounded-xs uppercase flex items-center gap-1 cursor-pointer transition-colors"
                        title={getTranslation(currentLang, 'generateCoupon')}
                      >
                        <Ticket className="w-3 h-3 text-amber-400" />
                        <span>{getTranslation(currentLang, 'coupon')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Scholarship Progress Card */}
        <div className="bg-white border border-slate-200 rounded-sm p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600" />
                <span>{getTranslation(currentLang, 'scholarshipProgress')}</span>
              </h3>
              <button
                onClick={() => onNavigate('scholarships')}
                className="text-xs font-bold font-mono uppercase tracking-wider text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                <span>Manage</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-4">
              {scholarships.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs font-mono">
                  No scholarships configured.
                </div>
              ) : (
                scholarships.map((sch, index) => {
                  const winnersForSch = recentWinners.filter((w) => w.ScholarshipID === sch.ScholarshipID).length;
                  const totalWinnersNeeded = sch['Number of Winners'] || 1;
                  const percent = Math.min(Math.round((winnersForSch / totalWinnersNeeded) * 100), 100);

                  return (
                    <div key={sch.ScholarshipID ? `${sch.ScholarshipID}-${index}` : `sch-${index}`} className="p-4 rounded-sm bg-slate-50 border border-slate-100 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-900 text-sm block">
                            {sch['Scholarship Name']}
                          </span>
                          <span className="text-xs text-slate-500 font-mono">
                            Prize: <strong className="text-emerald-700">{sch.Prize}</strong>
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded-none ${
                            sch.Status === 'Active'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : sch.Status === 'Completed'
                              ? 'bg-blue-50 text-blue-800 border border-blue-200'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {sch.Status}
                        </span>
                      </div>

                      {/* Geometric Linear Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-mono font-medium text-slate-500">
                          <span>Progress</span>
                          <span>{winnersForSch} / {totalWinnersNeeded} ({percent}%)</span>
                        </div>
                        <div className="w-full h-1 bg-slate-200">
                          <div
                            className="h-full bg-indigo-500 transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Coupon Modal */}
      <CouponModal
        winner={selectedWinnerForCoupon}
        isOpen={!!selectedWinnerForCoupon}
        onClose={() => setSelectedWinnerForCoupon(null)}
        currentLang={currentLang}
      />
    </div>
  );
};
