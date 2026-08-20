import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { DrawLog, Language } from '../types';
import { getTranslation } from '../translations';
import { api } from '../services/api';
import { FileText, RefreshCw, Download, Search, ShieldCheck, FileSpreadsheet } from 'lucide-react';

interface ReportsPageProps {
  currentLang: Language;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ currentLang }) => {
  const [logs, setLogs] = useState<DrawLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    const res = await api.getLogs();
    setLoading(false);
    if (res.success && res.data) {
      setLogs(res.data);
    }
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const q = searchQuery.toLowerCase().trim();
      return (
        !q ||
        String(log.LogID ?? '').toLowerCase().includes(q) ||
        String(log.Action ?? '').toLowerCase().includes(q) ||
        String(log.StudentID ?? '').toLowerCase().includes(q) ||
        String(log.Details ?? '').toLowerCase().includes(q)
      );
    });
  }, [logs, searchQuery]);

  const handleExportCsv = () => {
    if (logs.length === 0) return;
    let csv = '\uFEFFLogID,ScholarshipID,Action,StudentID,Details,Date,Time\n';
    filteredLogs.forEach((l) => {
      csv += `"${l.LogID}","${l.ScholarshipID}","${l.Action}","${l.StudentID}","${l.Details}","${l.Date}","${l.Time}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'system_draw_logs.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (logs.length === 0) return;
    const excelData = filteredLogs.map((l) => ({
      'LogID': l.LogID,
      'ScholarshipID': l.ScholarshipID,
      'Action': l.Action,
      'StudentID': l.StudentID,
      'Details': l.Details,
      'Date': l.Date,
      'Time': l.Time,
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    ws['!cols'] = [
      { wch: 16 },
      { wch: 16 },
      { wch: 22 },
      { wch: 16 },
      { wch: 32 },
      { wch: 14 },
      { wch: 14 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'AuditLogs');
    XLSX.writeFile(wb, 'system_draw_logs.xlsx');
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-light text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <span>{getTranslation(currentLang, 'reportsAndLogs')}</span>
          </h2>
          <p className="text-xs font-mono text-slate-500 mt-1 uppercase tracking-wider">
            SYSTEM AUDIT TRAILS • DRAW EVENTS & OVERRIDES
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadLogs}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-sm transition-colors shadow-xs cursor-pointer"
            title="Refresh Logs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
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

      {/* Search Input */}
      <div className="bg-white p-4 rounded-sm border border-slate-200">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search draw logs..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-sm text-xs font-mono focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white rounded-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-700">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-widest border-b border-slate-200 text-[10px]">
              <tr>
                <th className="px-4 py-3.5 font-mono">{getTranslation(currentLang, 'logId')}</th>
                <th className="px-4 py-3.5">{getTranslation(currentLang, 'action')}</th>
                <th className="px-4 py-3.5 font-mono">{getTranslation(currentLang, 'scholarships')}</th>
                <th className="px-4 py-3.5 font-mono">{getTranslation(currentLang, 'studentId')}</th>
                <th className="px-4 py-3.5">{getTranslation(currentLang, 'details')}</th>
                <th className="px-4 py-3.5 font-mono">{getTranslation(currentLang, 'dateTime')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400 font-mono">
                    No log records found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, index) => (
                  <tr key={log.LogID ? `${log.LogID}-${index}` : index} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-slate-400 font-bold">
                      {log.LogID}
                    </td>

                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      <span className="inline-block px-2.5 py-0.5 bg-indigo-50 text-indigo-800 font-mono text-[11px] uppercase tracking-wider border border-indigo-200">
                        {log.Action}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 font-mono text-slate-600">
                      {log.ScholarshipID}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-slate-800">
                      {log.StudentID}
                    </td>

                    <td className="px-4 py-3.5 text-slate-700">
                      {log.Details}
                    </td>

                    <td className="px-4 py-3.5 text-slate-500 font-mono">
                      {log.Date} {log.Time}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
