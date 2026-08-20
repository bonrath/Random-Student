import React, { useState, useEffect } from 'react';
import { Scholarship, Student, Winner, Language, Settings, isYes, isNo, isActiveSch } from '../types';
import { getTranslation } from '../translations';
import { api } from '../services/api';
import { DrawAnimation } from '../components/DrawAnimation';
import { WinnerModal } from '../components/WinnerModal';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  Award,
  Users,
  Trophy,
  UserCheck,
  Dices,
  Sparkles,
  AlertCircle,
  RotateCcw,
  ListOrdered,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface DrawPageProps {
  scholarships: Scholarship[];
  students?: Student[];
  winners?: Winner[];
  onDrawCompleted: (scholarshipId: string, winners: Winner[]) => void;
  currentLang: Language;
  settings: Settings;
  onRefreshData: () => void;
}

export const DrawPage: React.FC<DrawPageProps> = ({
  scholarships,
  students,
  winners,
  onDrawCompleted,
  currentLang,
  settings,
  onRefreshData,
}) => {
  const [selectedSchId, setSelectedSchId] = useState<string>('');
  const [selectedScholarship, setSelectedScholarship] = useState<Scholarship | null>(null);
  const [eligibleStudents, setEligibleStudents] = useState<Student[]>([]);
  const [drawnWinners, setDrawnWinners] = useState<Winner[]>([]);
  const [loadingEligible, setLoadingEligible] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<string>('បាត់ដំបង');

  const branches = [
    'បាត់ដំបង',
    'ភ្នំពេញ',
    'សៀមរាប',
    'កំពង់ចាម',
    'បន្ទាយមានជ័យ',
  ];

  // Draw State Lifecycle
  const [isConfirmingDraw, setIsConfirmingDraw] = useState(false);
  const [isConfirmingResetAll, setIsConfirmingResetAll] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentSpinningStudent, setCurrentSpinningStudent] = useState<Student | null>(null);
  const [spinningPhone, setSpinningPhone] = useState<string>('---');
  const [spinningName, setSpinningName] = useState<string>('---');
  const [currentWinner, setCurrentWinner] = useState<Winner | null>(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [drawError, setDrawError] = useState<string>('');

  // Spinning interval & draw refs
  const spinIntervalRef = React.useRef<NodeJS.Timeout | null>(null);
  const renderedStudentRef = React.useRef<Student | null>(null);
  const isStoppingRef = React.useRef<boolean>(false);

  // Sync rendered student with state on every render so ref strictly matches DOM
  renderedStudentRef.current = currentSpinningStudent;

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (spinIntervalRef.current) clearInterval(spinIntervalRef.current);
    };
  }, []);

  // Format phone helper for display (e.g. 884 416 748)
  const formatPhone = (phone: any) => {
    const str = String(phone ?? '');
    if (!str) return '---';
    const clean = str.replace(/\D/g, '');
    if (clean.length === 9) {
      return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6)}`;
    }
    return str;
  };

  // Start spinning draw
  const startSpinningDraw = () => {
    if (!selectedScholarship) return;
    if (eligibleStudents.length === 0) {
      setDrawError(getTranslation(currentLang, 'noEligibleStudents'));
      return;
    }

    const totalNeeded = selectedScholarship['Number of Winners'] || 1;
    if (drawnWinners.length >= totalNeeded) {
      setDrawError(getTranslation(currentLang, 'allWinnersSelected'));
      return;
    }

    setDrawError('');
    setIsDrawing(true);
    setCurrentWinner(null);
    isStoppingRef.current = false;

    if (eligibleStudents.length > 0) {
      const initialIndex = Math.floor(Math.random() * eligibleStudents.length);
      const initialStudent = eligibleStudents[initialIndex];
      setCurrentSpinningStudent(initialStudent);
      renderedStudentRef.current = initialStudent;
      setSpinningPhone(formatPhone(initialStudent.Phone));
      setSpinningName(initialStudent['Student Name']);
    }

    // Start 40ms phone and name cycling animation matching display frames
    if (spinIntervalRef.current) clearInterval(spinIntervalRef.current);
    spinIntervalRef.current = setInterval(() => {
      if (eligibleStudents.length > 0) {
        const randIndex = Math.floor(Math.random() * eligibleStudents.length);
        const randStudent = eligibleStudents[randIndex];
        setCurrentSpinningStudent(randStudent);
        setSpinningPhone(formatPhone(randStudent.Phone));
        setSpinningName(randStudent['Student Name']);
      } else {
        const randNum = Math.floor(100000000 + Math.random() * 900000000).toString();
        setSpinningPhone(formatPhone(randNum));
        setSpinningName('នី ចំរើន');
      }
    }, 40);
  };

  // Stop spinning draw & save the exact person visible on screen as the winner
  const stopSpinningDraw = async () => {
    if (isStoppingRef.current) return;
    isStoppingRef.current = true;

    if (spinIntervalRef.current) {
      clearInterval(spinIntervalRef.current);
      spinIntervalRef.current = null;
    }

    // Capture the exact student displayed on screen (rendered in DOM) at the moment Stop was clicked
    let candidate = renderedStudentRef.current || currentSpinningStudent;
    if (!candidate && eligibleStudents.length > 0) {
      candidate = eligibleStudents[Math.floor(Math.random() * eligibleStudents.length)];
    }

    if (!candidate) {
      setIsDrawing(false);
      isStoppingRef.current = false;
      setDrawError(getTranslation(currentLang, 'noEligibleStudents'));
      return;
    }

    // Freeze display on chosen student
    setSpinningPhone(formatPhone(candidate.Phone));
    setSpinningName(candidate['Student Name']);

    try {
      const res = await api.startDraw(selectedSchId, candidate.StudentID);

      if (res.success && res.data) {
        const winner = res.data;
        setCurrentWinner(winner);
        setShowWinnerModal(true);
        setIsDrawing(false);
        isStoppingRef.current = false;

        setDrawnWinners((prev) => {
          if (prev.some((w) => w.StudentID === winner.StudentID)) return prev;
          return [...prev, winner];
        });
        setEligibleStudents((prev) => prev.filter((s) => s.StudentID !== winner.StudentID));
      } else {
        setIsDrawing(false);
        isStoppingRef.current = false;
        setDrawError(res.message || getTranslation(currentLang, 'noEligibleStudents'));
      }
    } catch (err: any) {
      setIsDrawing(false);
      isStoppingRef.current = false;
      setDrawError(err.message || 'Failed to select winner');
    }
  };

  // Auto-select first active scholarship if available
  useEffect(() => {
    if (scholarships.length > 0 && !selectedSchId) {
      const active = scholarships.find((s) => isActiveSch(s.Status)) || scholarships[0];
      setSelectedSchId(active.ScholarshipID);
    }
  }, [scholarships, selectedSchId]);

  // Load selected scholarship details and eligible students & past winners instantly
  useEffect(() => {
    if (!selectedSchId || isDrawing) return;

    const sch = scholarships.find((s) => s.ScholarshipID === selectedSchId) || null;
    setSelectedScholarship(sch);

    if (students && winners) {
      const schWinnersMap = new Map<string, Winner>();
      winners
        .filter((w) => w.ScholarshipID === selectedSchId)
        .forEach((w) => {
          const stId = String(w.StudentID ?? '').trim().toLowerCase();
          if (stId && !schWinnersMap.has(stId)) {
            schWinnersMap.set(stId, w);
          }
        });
      const schWinners = Array.from(schWinnersMap.values());

      const eligible = students.filter(
        (s) => isYes(s.Eligible) && isNo(s.Winner)
      );
      setDrawnWinners(schWinners);
      setEligibleStudents(eligible);
      setLoadingEligible(false);
    } else {
      loadScholarshipDrawData(selectedSchId);
    }
  }, [selectedSchId, scholarships, students, winners, isDrawing]);

  const loadScholarshipDrawData = async (schId: string) => {
    setLoadingEligible(true);
    setDrawError('');

    try {
      const [studentsRes, winnersRes] = await Promise.all([
        api.getEligibleStudents(),
        api.getWinners(),
      ]);

      if (studentsRes.success && studentsRes.data) {
        setEligibleStudents(studentsRes.data);
      }

      if (winnersRes.success && winnersRes.data) {
        const schWinnersMap = new Map<string, Winner>();
        winnersRes.data
          .filter((w) => w.ScholarshipID === schId)
          .forEach((w) => {
            const stId = String(w.StudentID ?? '').trim().toLowerCase();
            if (stId && !schWinnersMap.has(stId)) {
              schWinnersMap.set(stId, w);
            }
          });
        setDrawnWinners(Array.from(schWinnersMap.values()));
      }
    } catch (e: any) {
      setDrawError(e.message || 'Error loading draw data');
    } finally {
      setLoadingEligible(false);
    }
  };

  const handleClearWinner = () => {
    setDrawnWinners([]);
  };

  const handleResetAllWinners = async () => {
    setIsConfirmingResetAll(false);
    await api.resetAllWinners(selectedSchId || 'ALL');
    setDrawnWinners([]);
    onRefreshData();
  };

  const handleStartDrawClick = () => {
    if (!selectedScholarship) return;
    if (eligibleStudents.length === 0) {
      setDrawError(getTranslation(currentLang, 'noEligibleStudents'));
      return;
    }

    const totalNeeded = selectedScholarship['Number of Winners'] || 1;
    if (drawnWinners.length >= totalNeeded) {
      setDrawError(getTranslation(currentLang, 'allWinnersSelected'));
      return;
    }

    setIsConfirmingDraw(true);
  };

  const executeDraw = async () => {
    setIsConfirmingDraw(false);
    setDrawError('');
    setIsDrawing(true);

    try {
      // BACKEND SECURE DRAW CALL
      const res = await api.startDraw(selectedSchId);

      if (res.success && res.data) {
        setCurrentWinner(res.data);
      } else {
        setIsDrawing(false);
        setDrawError(res.message || getTranslation(currentLang, 'noEligibleStudents'));
      }
    } catch (err: any) {
      setIsDrawing(false);
      setDrawError(err.message || 'Failed to select winner');
    }
  };

  const handleAnimationComplete = () => {
    setIsDrawing(false);
    if (currentWinner) {
      setShowWinnerModal(true);
      // Append new winner to drawn winners list
      setDrawnWinners((prev) => [...prev, currentWinner]);
      // Remove won student from local eligible list
      setEligibleStudents((prev) => prev.filter((s) => s.StudentID !== currentWinner.StudentID));
      onRefreshData();
    }
  };

  const handleCloseWinnerModal = () => {
    setShowWinnerModal(false);

    // Check if campaign is finished
    if (selectedScholarship) {
      const totalNeeded = selectedScholarship['Number of Winners'] || 1;
      if (drawnWinners.length >= totalNeeded) {
        onDrawCompleted(selectedSchId, drawnWinners);
      }
    }
  };

  const handleNextWinner = () => {
    setShowWinnerModal(false);
    setTimeout(() => {
      handleStartDrawClick();
    }, 400);
  };

  const totalNeeded = selectedScholarship ? selectedScholarship['Number of Winners'] || 1 : 0;
  const alreadySelected = drawnWinners.length;
  const remaining = Math.max(totalNeeded - alreadySelected, 0);

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in pb-16">
      {/* Top 2 Dropdowns Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* 1. Branch Selector */}
        <div>
          <label className="block text-sm font-bold text-slate-800 mb-1.5 font-sans">
            {currentLang === 'km' ? '១. ជ្រើសរើសសាខា :' : '1. Select Branch :'}
          </label>
          <div className="relative">
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              disabled={isDrawing}
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-md text-sm font-bold text-slate-900 focus:ring-2 focus:ring-red-500 focus:border-red-500 shadow-xs appearance-none cursor-pointer"
            >
              {branches.map((b, idx) => (
                <option key={`${b}-${idx}`} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-500 text-xs">
              ▼
            </div>
          </div>
        </div>

        {/* 2. Skill/Scholarship Selector */}
        <div>
          <label className="block text-sm font-bold text-slate-800 mb-1.5 font-sans">
            {currentLang === 'km' ? '២. ជ្រើសរើសអាហារូបករណ៍ :' : '2. Select Scholarship :'}
          </label>
          <div className="relative">
            <select
              value={selectedSchId}
              onChange={(e) => setSelectedSchId(e.target.value)}
              disabled={isDrawing}
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-md text-sm font-bold text-slate-900 focus:ring-2 focus:ring-red-500 focus:border-red-500 shadow-xs appearance-none cursor-pointer"
            >
              {scholarships.map((sch, idx) => (
                <option key={sch.ScholarshipID ? `${sch.ScholarshipID}-${idx}` : idx} value={sch.ScholarshipID}>
                  {sch['Scholarship Name']}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-500 text-xs">
              ▼
            </div>
          </div>
        </div>
      </div>

      {/* Main Red Master-IT Banner (User's Image) */}
      <div className="relative bg-[#d60000] rounded-t-lg overflow-hidden shadow-md flex items-center justify-center min-h-[220px] sm:min-h-[280px]">
        <img
          src="https://lh3.googleusercontent.com/d/1eM8ex0Rfa9tMCOvdJVqHPNkQGRL6619q"
          alt="Master-IT Banner"
          referrerPolicy="no-referrer"
          className="w-full h-auto object-cover max-h-[380px] block"
          onError={(e) => {
            // Fallback to uc export link if lh3 fails
            const target = e.currentTarget;
            if (target.src !== 'https://drive.google.com/uc?export=view&id=1eM8ex0Rfa9tMCOvdJVqHPNkQGRL6619q') {
              target.src = 'https://drive.google.com/uc?export=view&id=1eM8ex0Rfa9tMCOvdJVqHPNkQGRL6619q';
            }
          }}
        />
      </div>

      {/* Main Control Card (White Container with 2 Columns) */}
      <div className="bg-white rounded-b-lg border border-slate-200 border-t-0 p-6 sm:p-8 shadow-md">
        {drawError && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium rounded-md flex items-center gap-3 font-mono">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{drawError}</span>
          </div>
        )}

        {/* Main 2-Column Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {/* Left Column: Drawing Trigger & Lucky Number */}
          <div className="space-y-6 pr-0 md:pr-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="text-sm font-bold text-slate-700 font-sans">
                {currentLang === 'km' ? 'លេខផ្សងសំណាង:' : 'Lucky Code:'}{' '}
                <span className="font-mono text-slate-900 font-extrabold text-base">
                  {isDrawing
                    ? String(spinningPhone ?? '').replace(/\s+/g, '')
                    : drawnWinners.length > 0
                    ? String(drawnWinners[drawnWinners.length - 1].Phone ?? '').replace(/\s+/g, '')
                    : '---'}
                </span>
              </div>

              <div className="text-lg sm:text-xl font-bold text-slate-900 font-sans leading-relaxed">
                {currentLang === 'km' ? 'អ្នកឈ្នះបានទៅលើ:' : 'Winner selected:'}{' '}
                <span className="text-slate-900 font-sans text-xl sm:text-2xl font-black block sm:inline mt-1 sm:mt-0">
                  {isDrawing
                    ? (currentLang === 'km' ? '???' : '???')
                    : drawnWinners.length > 0
                    ? drawnWinners[drawnWinners.length - 1]['Student Name']
                    : '---'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap" style={{ height: '63.0972px' }}>
              {isDrawing ? (
                <button
                  onClick={stopSpinningDraw}
                  className="py-2.5 px-6 rounded-md font-bold text-sm bg-amber-400 hover:bg-amber-500 text-slate-900 transition-all shadow-sm active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-900 animate-ping" />
                  <span>{currentLang === 'km' ? 'បញ្ឈប់' : 'Stop'}</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={startSpinningDraw}
                    disabled={loadingEligible || remaining === 0 || eligibleStudents.length === 0}
                    className={`py-2.5 px-6 rounded-md font-bold text-sm transition-all shadow-sm active:scale-95 cursor-pointer ${
                      remaining > 0 && eligibleStudents.length > 0
                        ? 'bg-[#ef4444] hover:bg-red-600 text-white'
                        : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {getTranslation(currentLang, 'startDraw')}
                  </button>

                  <button
                    onClick={handleClearWinner}
                    disabled={isDrawing || drawnWinners.length === 0}
                    className="py-2.5 px-4 rounded-md font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all shadow-sm active:scale-95 cursor-pointer flex items-center gap-1.5 border border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed"
                    title={currentLang === 'km' ? 'សម្អាតទិន្នន័យអ្នកឈ្នះ' : 'Clear winner display'}
                  >
                    <RotateCcw className="w-4 h-4 text-slate-600" />
                    <span>{currentLang === 'km' ? 'សម្អាត' : 'Clear'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right Column: Winner Announcement Details */}
          <div className="pt-6 md:pt-0 pl-0 md:pl-8 space-y-5 flex flex-col justify-between">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-4 font-sans">
                {currentLang === 'km' ? 'អបអរសាទរអ្នកឈ្នះអាហារូបករណ៍' : 'Scholarship Winner Details'}
              </h3>

              <div className="space-y-2 text-sm text-slate-800 font-sans leading-relaxed">
                {drawnWinners.length > 0 ? (
                  <>
                    <div className="flex gap-2 items-baseline">
                      <span className="font-bold text-slate-900 min-w-[90px] shrink-0">
                        {currentLang === 'km' ? 'ឈ្មោះ:' : 'Name:'}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {drawnWinners[drawnWinners.length - 1]['Student Name']}
                      </span>
                    </div>

                    <div className="flex gap-2 items-baseline">
                      <span className="font-bold text-slate-900 min-w-[90px] shrink-0" style={{ marginBottom: '6px', marginRight: '13px' }}>
                        {currentLang === 'km' ? 'លេខទូរស័ព្ទ:' : 'Phone:'}
                      </span>
                      <span className="font-mono font-bold text-slate-800">
                        {formatPhone(drawnWinners[drawnWinners.length - 1].Phone)}
                      </span>
                    </div>

                    <div className="flex gap-2 items-baseline">
                      <span className="font-bold text-slate-900 min-w-[90px] shrink-0">
                        {currentLang === 'km' ? 'កម្មវិធី:' : 'Scholarship:'}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {selectedScholarship ? selectedScholarship['Scholarship Name'] : ''}
                      </span>
                    </div>

                    <div className="flex gap-2 items-baseline">
                      <span className="font-bold text-slate-900 min-w-[90px] shrink-0">
                        {currentLang === 'km' ? 'សាខា:' : 'Branch:'}
                      </span>
                      <span className="font-semibold text-slate-800">{selectedBranch}</span>
                    </div>
                  </>
                ) : (
                  <div className="text-slate-400 font-medium py-2">
                    {currentLang === 'km' ? 'ជ័យលាភី' : 'Pending draw winner...'}
                  </div>
                )}
              </div>
            </div>

            <div>
              <button
                onClick={() => window.print()}
                className="py-2 px-6 bg-[#ef4444] hover:bg-red-600 text-white font-bold text-xs rounded-md shadow-sm transition-all cursor-pointer active:scale-95"
              >
                {currentLang === 'km' ? 'បោះពុម្ព' : 'Print'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer copyright note */}
      <div className="text-center text-xs text-slate-500 font-medium py-3 font-sans">
        {currentLang === 'km'
          ? 'រក្សាសិទ្ធិគ្រប់យ៉ាងដោយសាលាម៉ាស្ទ័រអាយធី - ជំនាន់ទី ១.០'
          : 'All rights reserved by Master-IT School - Version 1.0'}
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={isConfirmingDraw}
        title={getTranslation(currentLang, 'confirmStartDraw')}
        message={
          currentLang === 'km'
            ? `កម្មវិធីអាហារូបករណ៍: ${selectedScholarship?.['Scholarship Name']} (${selectedScholarship?.Prize})\nចំនួនសិស្សមានសិទ្ធិ: ${eligibleStudents.length} នាក់`
            : `Scholarship: ${selectedScholarship?.['Scholarship Name']} (${selectedScholarship?.Prize})\nEligible Students: ${eligibleStudents.length}`
        }
        confirmText={getTranslation(currentLang, 'startDraw')}
        onConfirm={executeDraw}
        onCancel={() => setIsConfirmingDraw(false)}
        currentLang={currentLang}
      />

      {/* Winner Celebration Modal */}
      <WinnerModal
        winner={currentWinner}
        isOpen={showWinnerModal}
        onClose={handleCloseWinnerModal}
        currentLang={currentLang}
        enableSound={settings.EnableSound === 'Yes'}
        enableConfetti={settings.EnableConfetti === 'Yes'}
        onNextWinner={handleNextWinner}
        hasMoreWinners={remaining > 0 && eligibleStudents.length > 0}
      />
    </div>
  );
};
