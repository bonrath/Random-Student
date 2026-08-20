import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Winner, Scholarship, Language, ActivePage } from '../types';
import { getTranslation } from '../translations';
import { CouponModal } from '../components/CouponModal';
import {
  Trophy,
  Printer,
  Download,
  Dices,
  Calendar,
  Award,
  Phone,
  CheckCircle2,
  Ticket,
  FileSpreadsheet,
} from 'lucide-react';

interface DrawResultsPageProps {
  scholarship: Scholarship | null;
  winners: Winner[];
  onNavigate: (page: ActivePage) => void;
  currentLang: Language;
}

export const DrawResultsPage: React.FC<DrawResultsPageProps> = ({
  scholarship,
  winners,
  onNavigate,
  currentLang,
}) => {
  const [selectedWinnerForCoupon, setSelectedWinnerForCoupon] = useState<Winner | null>(null);
  const [isBatchCouponOpen, setIsBatchCouponOpen] = useState(false);
  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (winners.length === 0) return;
    let csv = '\uFEFFDrawID,ScholarshipID,Scholarship Name,StudentID,Student Name,Phone,Prize,DrawDate,DrawTime\n';
    winners.forEach((w) => {
      csv += `"${w.DrawID}","${w.ScholarshipID}","${w['Scholarship Name']}","${w.StudentID}","${w['Student Name']}","${w.Phone || ''}","${w.Prize}","${w.DrawDate}","${w.DrawTime}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `draw_results_${scholarship?.ScholarshipID || 'campaign'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (winners.length === 0) return;
    const excelData = winners.map((w) => ({
      'DrawID': w.DrawID,
      'ScholarshipID': w.ScholarshipID,
      'Scholarship Name': w['Scholarship Name'],
      'StudentID': w.StudentID,
      'Student Name': w['Student Name'],
      'Phone': w.Phone || '',
      'Prize': w.Prize,
      'DrawDate': w.DrawDate,
      'DrawTime': w.DrawTime,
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
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    XLSX.writeFile(wb, `draw_results_${scholarship?.ScholarshipID || 'campaign'}.xlsx`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-16">
      {/* Printable Area Container */}
      <div id="printable-area" className="bg-white rounded-sm border border-slate-200 p-6 sm:p-10 space-y-8">
        {/* Header */}
        <div className="text-center space-y-2 border-b border-slate-200 pb-6">
          <div className="text-3xl mb-1">🎉</div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {getTranslation(currentLang, 'drawResultsTitle')}
          </h2>
          <p className="text-xs text-slate-500 font-mono uppercase tracking-wider">
            {currentLang === 'km' ? 'បញ្ជីឈ្មោះសិស្សដែលទទួលបានអាហារូបករណ៍ផ្លូវការ' : 'Official Selected Scholarship Winners List'}
          </p>
        </div>

        {/* Campaign Info Cards */}
        {scholarship && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-sm border border-slate-200 text-xs font-mono">
            <div>
              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                {getTranslation(currentLang, 'scholarshipName')}
              </span>
              <span className="font-bold text-slate-900 text-sm">
                {scholarship['Scholarship Name']}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                {getTranslation(currentLang, 'prize')}
              </span>
              <span className="font-bold text-emerald-700 text-sm">
                {scholarship.Prize}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                {getTranslation(currentLang, 'drawDate')}
              </span>
              <span className="font-bold text-indigo-700 text-sm">
                {new Date().toISOString().split('T')[0]}
              </span>
            </div>
          </div>
        )}

        {/* Winners List Grid */}
        <div>
          <h3 className="text-xs font-mono font-bold text-slate-700 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>{getTranslation(currentLang, 'winnerList')} ({winners.length})</span>
          </h3>

          <div className="space-y-3">
            {winners.map((winner, index) => (
              <div
                key={winner.DrawID ? `${winner.DrawID}-${index}` : `winner-${index}`}
                className="p-4 rounded-sm bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-sm bg-slate-900 text-amber-400 font-mono font-bold text-sm flex items-center justify-center shrink-0">
                    #{index + 1}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-base">
                      {winner['Student Name']}
                    </div>
                    <div className="text-xs text-slate-500 font-mono flex items-center gap-3 mt-0.5">
                      <span>ID: {winner.StudentID}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {winner.Phone || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center font-mono">
                  <span className="px-3 py-1 bg-amber-50 text-amber-800 font-bold text-xs border border-amber-200">
                    {winner.Prize}
                  </span>
                  <button
                    onClick={() => setSelectedWinnerForCoupon(winner)}
                    className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-xs border border-slate-800 rounded-sm uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Ticket className="w-3.5 h-3.5 text-amber-400" />
                    <span>{getTranslation(currentLang, 'coupon')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Action Buttons (Excluded from print) */}
      <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
        {winners.length > 0 && (
          <button
            onClick={() => setIsBatchCouponOpen(true)}
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-mono font-bold text-xs rounded-sm uppercase tracking-wider transition-all flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Ticket className="w-4 h-4 text-slate-950" />
            <span>{getTranslation(currentLang, 'generateAllCoupons')}</span>
          </button>
        )}

        <button
          onClick={handlePrint}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs rounded-sm uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>{getTranslation(currentLang, 'printResults')}</span>
        </button>

        <button
          onClick={handleExportExcel}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-mono font-bold text-xs rounded-sm uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-xs"
          title="Export Excel (.xlsx)"
        >
          <FileSpreadsheet className="w-4 h-4 text-white" />
          <span>{currentLang === 'km' ? 'នាំចេញ Excel' : 'Export Excel'}</span>
        </button>

        <button
          onClick={() => onNavigate('draw')}
          className="px-6 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white font-mono font-bold text-xs rounded-sm uppercase tracking-wider shadow-xs transition-all flex items-center gap-2 cursor-pointer"
        >
          <Dices className="w-4 h-4" />
          <span>{getTranslation(currentLang, 'newDraw')}</span>
        </button>
      </div>

      {/* Single Coupon Modal */}
      <CouponModal
        winner={selectedWinnerForCoupon}
        scholarship={scholarship}
        isOpen={!!selectedWinnerForCoupon}
        onClose={() => setSelectedWinnerForCoupon(null)}
        currentLang={currentLang}
      />

      {/* Batch Coupons Modal */}
      <CouponModal
        winners={winners}
        scholarship={scholarship}
        isOpen={isBatchCouponOpen}
        onClose={() => setIsBatchCouponOpen(false)}
        currentLang={currentLang}
      />
    </div>
  );
};
