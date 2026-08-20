import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Student, Language, isYes, cleanKhmerText } from '../types';
import { getTranslation } from '../translations';
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle,
  AlertTriangle,
  X,
  FileText,
  Layers,
  Sparkles,
  RefreshCw,
  Check,
} from 'lucide-react';

interface ImportStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (students: Student[]) => Promise<void>;
  existingStudentIds: string[];
  currentLang: Language;
}

interface ColumnMapping {
  idCol: string;
  nameCol: string;
  phoneCol: string;
  eligibleCol: string;
  winnerCol: string;
}

export const ImportStudentsModal: React.FC<ImportStudentsModalProps> = ({
  isOpen,
  onClose,
  onImport,
  existingStudentIds,
  currentLang,
}) => {
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [columns, setColumns] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<any[]>([]);

  const [mapping, setMapping] = useState<ColumnMapping>({
    idCol: '',
    nameCol: '',
    phoneCol: '',
    eligibleCol: '',
    winnerCol: '',
  });

  const [parsedRows, setParsedRows] = useState<Student[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [validRowsCount, setValidRowsCount] = useState(0);
  const [invalidRowsCount, setInvalidRowsCount] = useState(0);
  const [duplicateIdsCount, setDuplicateIdsCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [showMappingConfig, setShowMappingConfig] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  // Auto-identify best column match from headers
  const autoDetectColumns = (headerList: string[]): ColumnMapping => {
    const cleanHeaders = headerList.map((h) => ({
      original: h,
      clean: cleanKhmerText(h).toLowerCase().replace(/[\s_-]/g, ''),
    }));

    const findMatch = (patterns: string[]): string => {
      for (const pattern of patterns) {
        const found = cleanHeaders.find((h) => h.clean.includes(pattern) || pattern.includes(h.clean));
        if (found) return found.original;
      }
      return '';
    };

    // ID Matchers: Khmer & English
    const idCol = findMatch([
      'studentid',
      'student_id',
      'id',
      'code',
      'អត្តលេខ',
      'លេខសម្គាល់',
      'លេខកូដ',
      'អត្តលេខសិស្ស',
      'លេខសម្គាល់សិស្ស',
      'លរ',
      'ល.រ',
      'លំដាប់',
      'no',
    ]) || (headerList.length > 0 ? headerList[0] : '');

    // Name Matchers: Khmer & English
    const nameCol = findMatch([
      'studentname',
      'student_name',
      'fullname',
      'name',
      'ឈ្មោះសិស្ស',
      'ឈ្មោះ',
      'គោត្តនាមនិងនាម',
      'គោត្តនាម',
      'នាម',
      'ឈ្មោះពេញ',
      'សិស្ស',
    ]) || (headerList.length > 1 ? headerList[1] : '');

    // Phone Matchers: Khmer & English
    const phoneCol = findMatch([
      'phone',
      'phonenumber',
      'tel',
      'mobile',
      'contact',
      'លេខទូរស័ព្ទ',
      'ទូរស័ព្ទ',
      'ទំនាក់ទំនង',
      'លេខទំនាក់ទំនង',
      'ទូរសព្ទ',
    ]) || (headerList.length > 2 ? headerList[2] : '');

    // Eligible Matchers: Khmer & English
    const eligibleCol = findMatch([
      'eligible',
      'eligibility',
      'iseligible',
      'status',
      'មានសិទ្ធិ',
      'សិទ្ធិ',
      'សិទ្ធិចូលរួម',
      'សិទ្ធិទទួលបាន',
      'ជាប់សិទ្ធិ',
      'ស្ថានភាព',
    ]) || (headerList.length > 3 ? headerList[3] : '');

    // Winner Matchers: Khmer & English
    const winnerCol = findMatch([
      'winner',
      'iswinner',
      'winnerstatus',
      'អ្នកឈ្នះ',
      'ឈ្នះ',
      'ធ្លាប់ឈ្នះ',
      'ស្ថានភាពឈ្នះ',
    ]) || (headerList.length > 4 ? headerList[4] : '');

    return { idCol, nameCol, phoneCol, eligibleCol, winnerCol };
  };

  const processSheetData = (sheet: XLSX.WorkSheet, currentMap?: ColumnMapping) => {
    // Read raw 2D array or JSON from sheet
    const jsonRows: any[] = XLSX.utils.sheet_to_json(sheet, {
      defval: '',
      raw: false, // ensures all values are strings with full Unicode support
      dateNF: 'yyyy-mm-dd',
    });

    if (jsonRows.length === 0) {
      setRawRows([]);
      setColumns([]);
      setParsedRows([]);
      setTotalRows(0);
      setValidRowsCount(0);
      setInvalidRowsCount(0);
      setDuplicateIdsCount(0);
      return;
    }

    const firstRow = jsonRows[0];
    const detectedCols = Object.keys(firstRow);
    setColumns(detectedCols);
    setRawRows(jsonRows);

    const activeMapping = currentMap || autoDetectColumns(detectedCols);
    setMapping(activeMapping);

    // Parse the students
    parseRowsWithMapping(jsonRows, activeMapping);
  };

  const parseRowsWithMapping = (rows: any[], map: ColumnMapping) => {
    const validList: Student[] = [];
    const seenIds = new Set<string>(existingStudentIds.map((id) => cleanKhmerText(id).toLowerCase()));
    let validCount = 0;
    let invalidCount = 0;
    let dupCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rawId = map.idCol ? cleanKhmerText(row[map.idCol]) : '';
      const rawName = map.nameCol ? cleanKhmerText(row[map.nameCol]) : '';
      const rawPhone = map.phoneCol ? cleanKhmerText(row[map.phoneCol]) : '';
      const rawEligible = map.eligibleCol ? cleanKhmerText(row[map.eligibleCol]) : 'Yes';
      const rawWinner = map.winnerCol ? cleanKhmerText(row[map.winnerCol]) : 'No';

      const finalId = rawId || `ST${1000 + i + 1}`;
      const finalName = rawName;

      if (!finalName) {
        invalidCount++;
        continue;
      }

      if (seenIds.has(finalId.toLowerCase())) {
        dupCount++;
      } else {
        seenIds.add(finalId.toLowerCase());
        validCount++;

        const eligibleVal = isYes(rawEligible) ? 'Yes' : 'No';
        const winnerVal = isYes(rawWinner) ? 'Yes' : 'No';

        validList.push({
          StudentID: finalId,
          'Student Name': finalName,
          Phone: rawPhone,
          Eligible: eligibleVal as 'Yes' | 'No',
          Winner: winnerVal as 'Yes' | 'No',
        });
      }
    }

    setTotalRows(rows.length);
    setValidRowsCount(validCount);
    setInvalidRowsCount(invalidCount);
    setDuplicateIdsCount(dupCount);
    setParsedRows(validList);
  };

  const handleFileChange = async (file: File) => {
    if (!file) return;
    setFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      // Read with SheetJS - binary/array mode correctly reads UTF-8 Khmer Unicode without corruption
      const wb = XLSX.read(buffer, {
        type: 'array',
        cellDates: true,
        raw: false,
      });

      setWorkbook(wb);
      setSheetNames(wb.SheetNames);

      if (wb.SheetNames.length > 0) {
        const firstSheetName = wb.SheetNames[0];
        setSelectedSheet(firstSheetName);
        const sheet = wb.Sheets[firstSheetName];
        processSheetData(sheet);
      }
    } catch (err: any) {
      console.error('Error parsing spreadsheet:', err);
      alert(`Error reading file: ${err?.message || 'Could not parse Excel/CSV'}`);
    }
  };

  const handleSheetChange = (sheetName: string) => {
    if (!workbook) return;
    setSelectedSheet(sheetName);
    const sheet = workbook.Sheets[sheetName];
    if (sheet) {
      processSheetData(sheet);
    }
  };

  const handleMappingChange = (field: keyof ColumnMapping, value: string) => {
    const updated = { ...mapping, [field]: value };
    setMapping(updated);
    if (rawRows.length > 0) {
      parseRowsWithMapping(rawRows, updated);
    }
  };

  const handleDownloadExcelTemplate = () => {
    const templateData = [
      {
        'StudentID': 'ST101',
        'Student Name': 'សុខា',
        'Phone': '088123456',
        'Eligible': 'Yes',
        'Winner': 'No',
      },
      {
        'StudentID': 'ST102',
        'Student Name': 'សុភា',
        'Phone': '097123456',
        'Eligible': 'Yes',
        'Winner': 'No',
      },
      {
        'StudentID': 'ST103',
        'Student Name': 'រឿត ប៊ុនរ៉ាត់',
        'Phone': '096123456',
        'Eligible': 'Yes',
        'Winner': 'No',
      },
      {
        'StudentID': 'ST104',
        'Student Name': 'ចាន់ដារ៉ា',
        'Phone': '012345678',
        'Eligible': 'Yes',
        'Winner': 'No',
      },
      {
        'StudentID': 'ST105',
        'Student Name': 'ស្រីពៅ',
        'Phone': '015987654',
        'Eligible': 'Yes',
        'Winner': 'No',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    // Set nice column widths
    ws['!cols'] = [
      { wch: 15 },
      { wch: 25 },
      { wch: 18 },
      { wch: 15 },
      { wch: 15 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, 'student_import_template.xlsx');
  };

  const handleDownloadCsvTemplate = () => {
    const csvContent =
      '\uFEFF' + // UTF-8 BOM so Excel opens Khmer characters with 100% perfection!
      'StudentID,Student Name,Phone,Eligible,Winner\n' +
      'ST101,សុខា,088123456,Yes,No\n' +
      'ST102,សុភា,097123456,Yes,No\n' +
      'ST103,រឿត ប៊ុនរ៉ាត់,096123456,Yes,No\n' +
      'ST104,ចាន់ដារ៉ា,012345678,Yes,No\n' +
      'ST105,ស្រីពៅ,015987654,Yes,No\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'student_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmImport = async () => {
    if (parsedRows.length === 0) return;
    setLoading(true);
    await onImport(parsedRows);
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-5 sm:p-8 shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title & Subtitle */}
        <div className="mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
            <span>{getTranslation(currentLang, 'importStudentsTitle')}</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {getTranslation(currentLang, 'importStudentsSubtitle')}
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[11px] font-medium rounded-md border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>{getTranslation(currentLang, 'khmerEncodingNote')}</span>
          </div>
        </div>

        {/* Upload Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              handleFileChange(e.dataTransfer.files[0]);
            }
          }}
          className={`border-2 border-dashed rounded-xl p-6 mb-5 text-center transition-all cursor-pointer ${
            isDragOver
              ? 'border-indigo-500 bg-indigo-50/50'
              : fileName
              ? 'border-emerald-300 bg-emerald-50/30'
              : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50'
          }`}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls, .csv, .tsv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, text/csv"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFileChange(e.target.files[0]);
              }
            }}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center gap-2">
            <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
              <Upload className="w-6 h-6" />
            </div>
            <div className="text-sm font-bold text-slate-800">
              {fileName ? (
                <span className="text-emerald-700 flex items-center gap-1.5 justify-center">
                  <Check className="w-4 h-4" /> {fileName}
                </span>
              ) : (
                getTranslation(currentLang, 'dragDropText')
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              {currentLang === 'km'
                ? 'ទ្រទ្រង់ឯកសារ Excel (.xlsx, .xls) និង CSV (Unicode UTF-8)'
                : 'Supports Excel (.xlsx, .xls) and CSV (Unicode UTF-8)'}
            </p>
          </div>
        </div>

        {/* Template Downloads & Sheet Picker */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-3 bg-slate-50 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">
              {currentLang === 'km' ? 'ទាញយកគំរូ:' : 'Download Templates:'}
            </span>
            <button
              type="button"
              onClick={handleDownloadExcelTemplate}
              className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCsvTemplate}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>CSV (UTF-8)</span>
            </button>
          </div>

          {sheetNames.length > 1 && (
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-slate-500" />
              <label className="text-xs font-bold text-slate-700">
                {getTranslation(currentLang, 'selectSheet')}:
              </label>
              <select
                value={selectedSheet}
                onChange={(e) => handleSheetChange(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800"
              >
                {sheetNames.map((sn) => (
                  <option key={sn} value={sn}>
                    {sn}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Column Mapping Configuration (Toggleable / Auto-Mapped) */}
        {columns.length > 0 && (
          <div className="mb-5 border border-slate-200 rounded-xl p-4 bg-white">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  {getTranslation(currentLang, 'columnMapping')}
                </span>
                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-semibold rounded-md border border-indigo-100">
                  {getTranslation(currentLang, 'autoMapped')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowMappingConfig((prev) => !prev)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline"
              >
                {showMappingConfig
                  ? currentLang === 'km' ? 'លាក់ការផ្គូផ្គង' : 'Hide Mapping'
                  : currentLang === 'km' ? 'កែសម្រួលការផ្គូផ្គងជួរឈរ' : 'Customize Column Mapping'}
              </button>
            </div>

            {showMappingConfig && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    StudentID Column:
                  </label>
                  <select
                    value={mapping.idCol}
                    onChange={(e) => handleMappingChange('idCol', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="">-- Auto Generated ST101... --</option>
                    {columns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Student Name (ឈ្មោះ):
                  </label>
                  <select
                    value={mapping.nameCol}
                    onChange={(e) => handleMappingChange('nameCol', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-medium"
                  >
                    <option value="">-- Select Name Column --</option>
                    {columns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Phone (ទូរស័ព្ទ):
                  </label>
                  <select
                    value={mapping.phoneCol}
                    onChange={(e) => handleMappingChange('phoneCol', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="">-- None / Optional --</option>
                    {columns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Eligible (សិទ្ធិ):
                  </label>
                  <select
                    value={mapping.eligibleCol}
                    onChange={(e) => handleMappingChange('eligibleCol', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="">-- Default to Yes --</option>
                    {columns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Winner Status (ឈ្នះ):
                  </label>
                  <select
                    value={mapping.winnerCol}
                    onChange={(e) => handleMappingChange('winnerCol', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="">-- Default to No --</option>
                    {columns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stats Summary Cards */}
        {totalRows > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5 text-center text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-medium mb-0.5">{getTranslation(currentLang, 'totalRows')}</div>
              <div className="text-lg font-bold text-slate-800 font-mono">{totalRows}</div>
            </div>
            <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
              <div className="text-emerald-700 font-medium mb-0.5">{getTranslation(currentLang, 'validRows')}</div>
              <div className="text-lg font-bold text-emerald-800 font-mono">{validRowsCount}</div>
            </div>
            <div className="bg-rose-50 p-3 rounded-xl border border-rose-200">
              <div className="text-rose-700 font-medium mb-0.5">{getTranslation(currentLang, 'invalidRows')}</div>
              <div className="text-lg font-bold text-rose-800 font-mono">{invalidRowsCount}</div>
            </div>
            <div className="bg-amber-50 p-3 rounded-xl border border-amber-200">
              <div className="text-amber-700 font-medium mb-0.5">{getTranslation(currentLang, 'duplicateIds')}</div>
              <div className="text-lg font-bold text-amber-800 font-mono">{duplicateIdsCount}</div>
            </div>
          </div>
        )}

        {/* Preview Data Table */}
        {parsedRows.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                {getTranslation(currentLang, 'previewData')} ({parsedRows.length} {currentLang === 'km' ? 'នាក់' : 'students'})
              </h4>
              <span className="text-[11px] text-slate-500">
                {currentLang === 'km' ? 'បង្ហាញ 5 នាក់ដំបូង' : 'Showing first 5 rows'}
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-56">
              <table className="w-full text-xs text-left text-slate-700">
                <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200 text-[11px]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-mono">StudentID</th>
                    <th className="px-3.5 py-2.5">Student Name (ឈ្មោះ)</th>
                    <th className="px-3.5 py-2.5 font-mono">Phone (ទូរស័ព្ទ)</th>
                    <th className="px-3.5 py-2.5">Eligible</th>
                    <th className="px-3.5 py-2.5">Winner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {parsedRows.slice(0, 5).map((row, idx) => (
                    <tr key={row.StudentID ? `${row.StudentID}-${idx}` : idx} className="hover:bg-slate-50">
                      <td className="px-3.5 py-2.5 font-mono font-bold text-indigo-600">{row.StudentID}</td>
                      <td className="px-3.5 py-2.5 font-bold text-slate-900">{row['Student Name']}</td>
                      <td className="px-3.5 py-2.5 font-mono text-slate-600">{row.Phone || '-'}</td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded-sm ${
                            row.Eligible === 'Yes'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {row.Eligible}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded-sm ${
                            row.Winner === 'Yes'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {row.Winner}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsedRows.length > 5 && (
              <p className="text-[11px] text-slate-400 mt-2 text-center font-medium">
                + {parsedRows.length - 5} {currentLang === 'km' ? 'នាក់ទៀតនឹងត្រូវនាំចូល...' : 'more students will be imported...'}
              </p>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            {getTranslation(currentLang, 'cancel')}
          </button>
          <button
            type="button"
            disabled={loading || parsedRows.length === 0}
            onClick={handleConfirmImport}
            className="px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-200 transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{currentLang === 'km' ? 'កំពុងនាំចូល...' : 'Importing...'}</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>{`${getTranslation(currentLang, 'importNow')} (${parsedRows.length})`}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
