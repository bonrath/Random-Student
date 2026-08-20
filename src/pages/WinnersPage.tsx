import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Winner, Scholarship, Language } from '../types';
import { getTranslation } from '../translations';
import { api } from '../services/api';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { CouponModal } from '../components/CouponModal';
import { CouponCheckerModal } from '../components/CouponCheckerModal';
import {
  Trophy,
  Search,
  Filter,
  Download,
  Printer,
  RotateCcw,
  RefreshCw,
  Phone,
  Calendar,
  Ticket,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  ScanLine,
} from 'lucide-react';

interface WinnersPageProps {
  winners: Winner[];
  scholarships: Scholarship[];
  onRefreshData: () => void;
  currentLang: Language;
}

export const WinnersPage: React.FC<WinnersPageProps> = ({
  winners,
  scholarships,
  onRefreshData,
  currentLang,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSchFilter, setSelectedSchFilter] = useState('All');
  const [selectedClaimFilter, setSelectedClaimFilter] = useState<'All' | 'Claimed' | 'Unclaimed'>('All');

  // Reset modal state
  const [resetTarget, setResetTarget] = useState<{ studentId: string; drawId?: string; schId?: string } | null>(null);
  const [resetAllSchId, setResetAllSchId] = useState<string | null>(null);

  // Coupon modal state
  const [selectedWinnerForCoupon, setSelectedWinnerForCoupon] = useState<Winner | null>(null);
  const [isBatchCouponOpen, setIsBatchCouponOpen] = useState(false);
  const [isCheckerOpen, setIsCheckerOpen] = useState(false);
  const [updatingDrawId, setUpdatingDrawId] = useState<string | null>(null);

  // Calculate Claimed Stats
  const claimStats = useMemo(() => {
    const total = winners.length;
    const claimed = winners.filter((w) => w.Claimed === 'Yes').length;
    const unclaimed = total - claimed;
    const percentage = total > 0 ? Math.round((claimed / total) * 100) : 0;
    return { total, claimed, unclaimed, percentage };
  }, [winners]);

  const filteredWinners = useMemo(() => {
    return winners.filter((w) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        String(w.StudentID ?? '').toLowerCase().includes(query) ||
        String(w['Student Name'] ?? '').toLowerCase().includes(query) ||
        String(w.Phone ?? '').toLowerCase().includes(query) ||
        String(w['Scholarship Name'] ?? '').toLowerCase().includes(query) ||
        String(w.DrawID ?? '').toLowerCase().includes(query);

      const matchesSch = selectedSchFilter === 'All' || w.ScholarshipID === selectedSchFilter;

      const matchesClaim =
        selectedClaimFilter === 'All' ||
        (selectedClaimFilter === 'Claimed' && w.Claimed === 'Yes') ||
        (selectedClaimFilter === 'Unclaimed' && w.Claimed !== 'Yes');

      return matchesSearch && matchesSch && matchesClaim;
    });
  }, [winners, searchQuery, selectedSchFilter, selectedClaimFilter]);

  const handleToggleClaimStatus = async (winner: Winner) => {
    try {
      setUpdatingDrawId(winner.DrawID);
      const nextStatus: 'Yes' | 'No' = winner.Claimed === 'Yes' ? 'No' : 'Yes';
      await api.toggleWinnerClaimed(winner.DrawID, nextStatus, 'Staff Admin');
      onRefreshData();
    } catch (e) {
      console.error('Failed to toggle claim status', e);
    } finally {
      setUpdatingDrawId(null);
    }
  };

  const handleConfirmResetSingle = async () => {
    if (!resetTarget) return;
    await api.resetWinner(resetTarget.studentId, resetTarget.drawId, resetTarget.schId);
    setResetTarget(null);
    onRefreshData();
  };

  const handleConfirmResetAll = async () => {
    if (!resetAllSchId) return;
    await api.resetAllWinners(resetAllSchId);
    setResetAllSchId(null);
    onRefreshData();
  };

  const handleExportCsv = () => {
    if (winners.length === 0) return;
    // Add UTF-8 BOM (\uFEFF) to guarantee Khmer script compatibility in Excel
    let csv = '\uFEFFDrawID,ScholarshipID,Scholarship Name,StudentID,Student Name,Phone,Prize,DrawDate,DrawTime,DrawBy,Claimed,ClaimedDate,ClaimedTime,ClaimedBy\n';
    filteredWinners.forEach((w) => {
      csv += `"${w.DrawID}","${w.ScholarshipID}","${w['Scholarship Name']}","${w.StudentID}","${w['Student Name']}","${w.Phone || ''}","${w.Prize}","${w.DrawDate}","${w.DrawTime}","${w.DrawBy}","${w.Claimed || 'No'}","${w.ClaimedDate || ''}","${w.ClaimedTime || ''}","${w.ClaimedBy || ''}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'scholarship_winners_history.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (filteredWinners.length === 0) return;
    const excelData = filteredWinners.map((w) => ({
      'DrawID': w.DrawID,
      'ScholarshipID': w.ScholarshipID,
      'Scholarship Name': w['Scholarship Name'],
      'StudentID': w.StudentID,
      'Student Name': w['Student Name'],
      'Phone': w.Phone || '',
      'Prize': w.Prize,
      'DrawDate': w.DrawDate,
      'DrawTime': w.DrawTime,
      'DrawBy': w.DrawBy,
      'Claimed / Picked Up': w.Claimed || 'No',
      'Claimed Date': w.ClaimedDate || '',
      'Claimed Time': w.ClaimedTime || '',
      'Verified By': w.ClaimedBy || '',
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    ws['!cols'] = [
      { wch: 16 },
      { wch: 16 },
      { wch: 28 },
      { wch: 16 },
      { wch: 26 },
      { wch: 18 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 18 },
      { wch: 18 },
      { wch: 16 },
      { wch: 14 },
      { wch: 18 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Winners');
    XLSX.writeFile(wb, 'scholarship_winners_history.xlsx');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-light text-slate-900 tracking-tight flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span>{getTranslation(currentLang, 'winnerHistory')}</span>
          </h2>
          <p className="text-xs font-mono text-slate-500 mt-1 uppercase tracking-wider">
            HISTORICAL SELECTION LOGS • {winners.length} RECORDS • {claimStats.claimed} CLAIMED ({claimStats.percentage}%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {/* Quick Check / Scan Coupon Button */}
          <button
            onClick={() => setIsCheckerOpen(true)}
            className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold font-mono rounded-sm transition-all flex items-center gap-1.5 shadow-sm uppercase tracking-wider cursor-pointer"
          >
            <ScanLine className="w-4 h-4" />
            <span>{getTranslation(currentLang, 'checkCoupon')}</span>
          </button>

          {filteredWinners.length > 0 && (
            <button
              onClick={() => setIsBatchCouponOpen(true)}
              className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-bold font-mono rounded-sm transition-all flex items-center gap-1.5 shadow-xs uppercase tracking-wider cursor-pointer"
            >
              <Ticket className="w-4 h-4 text-amber-400" />
              <span>{getTranslation(currentLang, 'generateAllCoupons')}</span>
            </button>
          )}

          {winners.length > 0 && (
            <button
              onClick={() => setResetAllSchId('ALL')}
              className="px-3.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold font-mono rounded-sm transition-all flex items-center gap-1.5 shadow-xs uppercase tracking-wider cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-white" />
              <span>{currentLang === 'km' ? 'កំណត់ឡើងវិញទាំងអស់' : 'Reset Winner For All'}</span>
            </button>
          )}

          <button
            onClick={() => onRefreshData()}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-sm transition-colors shadow-xs cursor-pointer"
            title={getTranslation(currentLang, 'refreshData')}
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold font-mono rounded-sm transition-colors flex items-center gap-1.5 shadow-xs uppercase tracking-wider cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>{getTranslation(currentLang, 'printResults')}</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold font-mono rounded-sm transition-all flex items-center gap-1.5 uppercase tracking-wider shadow-xs cursor-pointer"
            title="Export Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{currentLang === 'km' ? 'នាំចេញ Excel' : 'Export Excel'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
        <div className="bg-white p-4 rounded-sm border border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
              {getTranslation(currentLang, 'winnerHistory')}
            </div>
            <div className="text-xl font-bold text-slate-900 font-mono mt-0.5">
              {claimStats.total}
            </div>
          </div>
          <div className="p-2.5 bg-slate-100 text-slate-600 rounded-sm">
            <Trophy className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => setSelectedClaimFilter('Claimed')}
          className={`p-4 rounded-sm border transition-all cursor-pointer flex items-center justify-between ${
            selectedClaimFilter === 'Claimed'
              ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200'
              : 'bg-white hover:bg-emerald-50/50 border-slate-200'
          }`}
        >
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{getTranslation(currentLang, 'totalClaimed')}</span>
            </div>
            <div className="text-xl font-bold text-emerald-700 font-mono mt-0.5">
              {claimStats.claimed}{' '}
              <span className="text-xs font-normal text-emerald-600">({claimStats.percentage}%)</span>
            </div>
          </div>
          <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-sm">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => setSelectedClaimFilter('Unclaimed')}
          className={`p-4 rounded-sm border transition-all cursor-pointer flex items-center justify-between ${
            selectedClaimFilter === 'Unclaimed'
              ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-200'
              : 'bg-white hover:bg-amber-50/50 border-slate-200'
          }`}
        >
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-amber-700 font-bold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{getTranslation(currentLang, 'totalUnclaimed')}</span>
            </div>
            <div className="text-xl font-bold text-amber-700 font-mono mt-0.5">
              {claimStats.unclaimed}
            </div>
          </div>
          <div className="p-2.5 bg-amber-100 text-amber-700 rounded-sm">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-sm border border-slate-200 flex flex-col md:flex-row gap-3 print:hidden">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={getTranslation(currentLang, 'searchWinners')}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-sm text-xs font-mono focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Pickup Status Filter */}
          <select
            value={selectedClaimFilter}
            onChange={(e) => setSelectedClaimFilter(e.target.value as any)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-sm text-xs font-mono font-bold text-slate-700 focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">{getTranslation(currentLang, 'allClaimStatus')}</option>
            <option value="Claimed">✓ {getTranslation(currentLang, 'claimed')}</option>
            <option value="Unclaimed">⏳ {getTranslation(currentLang, 'unclaimed')}</option>
          </select>

          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            value={selectedSchFilter}
            onChange={(e) => setSelectedSchFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-sm text-xs font-mono font-bold text-slate-700 focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">All Scholarships</option>
            {scholarships.map((sch, index) => (
              <option key={sch.ScholarshipID ? `${sch.ScholarshipID}-${index}` : index} value={sch.ScholarshipID}>
                {sch['Scholarship Name']}
              </option>
            ))}
          </select>

          {winners.length > 0 && (
            <button
              onClick={() => setResetAllSchId(selectedSchFilter === 'All' ? 'ALL' : selectedSchFilter)}
              className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-bold text-xs font-mono rounded-sm uppercase tracking-wider transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
              <span>
                {selectedSchFilter === 'All'
                  ? (currentLang === 'km' ? 'កំណត់ឡើងវិញទាំងអស់' : 'Reset Winner For All')
                  : (currentLang === 'km' ? 'កំណត់ឡើងវិញសម្រាប់អាហារូបករណ៍នេះ' : 'Reset All for this Campaign')}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Winners Table */}
      <div className="bg-white rounded-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-700">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-widest border-b border-slate-200 text-[10px]">
              <tr>
                <th className="px-4 py-3.5 font-mono">{getTranslation(currentLang, 'drawId')}</th>
                <th className="px-4 py-3.5">{getTranslation(currentLang, 'scholarships')}</th>
                <th className="px-4 py-3.5 font-mono">{getTranslation(currentLang, 'studentId')}</th>
                <th className="px-4 py-3.5">{getTranslation(currentLang, 'studentName')}</th>
                <th className="px-4 py-3.5 font-mono">{getTranslation(currentLang, 'phone')}</th>
                <th className="px-4 py-3.5">{getTranslation(currentLang, 'prize')}</th>
                <th className="px-4 py-3.5 font-mono">{getTranslation(currentLang, 'claimedStatus')}</th>
                <th className="px-4 py-3.5 font-mono">{getTranslation(currentLang, 'dateTime')}</th>
                <th className="px-4 py-3.5 text-right print:hidden">{getTranslation(currentLang, 'actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredWinners.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-400 font-mono">
                    No winner records found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredWinners.map((winner, index) => (
                  <tr key={winner.DrawID ? `${winner.DrawID}-${index}` : `winner-${index}`} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-slate-400 font-semibold">
                      {winner.DrawID}
                    </td>

                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {winner['Scholarship Name']}
                    </td>

                    <td className="px-4 py-3.5 font-mono font-bold text-indigo-600">
                      {winner.StudentID}
                    </td>

                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      🏆 {winner['Student Name']}
                    </td>

                    <td className="px-4 py-3.5 text-slate-600 font-mono">
                      {winner.Phone || '-'}
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="px-2.5 py-0.5 bg-amber-50 text-amber-800 font-mono font-bold text-[11px] border border-amber-200">
                        {winner.Prize}
                      </span>
                    </td>

                    {/* Interactive Reward Claim Status Column */}
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={updatingDrawId === winner.DrawID}
                        onClick={() => handleToggleClaimStatus(winner)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-mono font-bold transition-all border cursor-pointer ${
                          winner.Claimed === 'Yes'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200'
                        }`}
                        title={
                          winner.Claimed === 'Yes'
                            ? `Claimed on ${winner.ClaimedDate || ''} (Click to revert)`
                            : 'Click to mark as claimed / picked up'
                        }
                      >
                        {winner.Claimed === 'Yes' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{getTranslation(currentLang, 'claimed')}</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>{getTranslation(currentLang, 'unclaimed')}</span>
                          </>
                        )}
                      </button>
                    </td>

                    <td className="px-4 py-3.5 text-slate-500 font-mono">
                      {winner.DrawDate} {winner.DrawTime}
                    </td>

                    <td className="px-4 py-3.5 text-right print:hidden flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setSelectedWinnerForCoupon(winner)}
                        className="px-2.5 py-1 text-[10px] font-mono font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-sm uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer"
                        title={getTranslation(currentLang, 'generateCoupon')}
                      >
                        <Ticket className="w-3 h-3 text-amber-600" />
                        <span>{getTranslation(currentLang, 'coupon')}</span>
                      </button>

                      <button
                        onClick={() =>
                          setResetTarget({
                            studentId: winner.StudentID,
                            drawId: winner.DrawID,
                            schId: winner.ScholarshipID,
                          })
                        }
                        className="px-2.5 py-1 text-[10px] font-mono font-bold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-sm uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer"
                        title={getTranslation(currentLang, 'resetWinner')}
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{getTranslation(currentLang, 'resetWinner')}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmationModal
        isOpen={!!resetTarget}
        title={getTranslation(currentLang, 'resetWinner')}
        message={getTranslation(currentLang, 'confirmResetWinner')}
        onConfirm={handleConfirmResetSingle}
        onCancel={() => setResetTarget(null)}
        isDanger={true}
        currentLang={currentLang}
      />

      <ConfirmationModal
        isOpen={!!resetAllSchId}
        title={getTranslation(currentLang, 'resetAllWinners')}
        message={getTranslation(currentLang, 'confirmResetAll')}
        onConfirm={handleConfirmResetAll}
        onCancel={() => setResetAllSchId(null)}
        isDanger={true}
        currentLang={currentLang}
      />

      {/* Single Winner Coupon Modal */}
      <CouponModal
        winner={selectedWinnerForCoupon}
        isOpen={!!selectedWinnerForCoupon}
        onClose={() => setSelectedWinnerForCoupon(null)}
        currentLang={currentLang}
        onWinnerClaimUpdated={() => onRefreshData()}
      />

      {/* Batch Coupons Modal for Filtered Winners */}
      <CouponModal
        winners={filteredWinners}
        isOpen={isBatchCouponOpen}
        onClose={() => setIsBatchCouponOpen(false)}
        currentLang={currentLang}
        onWinnerClaimUpdated={() => onRefreshData()}
      />

      {/* Coupon Checker Modal for quick barcode / coupon lookup */}
      <CouponCheckerModal
        isOpen={isCheckerOpen}
        onClose={() => setIsCheckerOpen(false)}
        winners={winners}
        scholarships={scholarships}
        currentLang={currentLang}
        onWinnerClaimUpdated={() => onRefreshData()}
      />
    </div>
  );
};
