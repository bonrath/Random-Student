import React, { useEffect, useState, useRef } from 'react';
import { Student, Language } from '../types';
import { getTranslation } from '../translations';
import { soundManager } from '../services/audio';
import { Sparkles, Dices } from 'lucide-react';

interface DrawAnimationProps {
  eligibleStudents: Student[];
  finalWinner: Student | null;
  durationSeconds?: number;
  enableSound?: boolean;
  onAnimationComplete: () => void;
  currentLang: Language;
}

export const DrawAnimation: React.FC<DrawAnimationProps> = ({
  eligibleStudents,
  finalWinner,
  durationSeconds = 5,
  enableSound = true,
  onAnimationComplete,
  currentLang,
}) => {
  const [currentName, setCurrentName] = useState<string>('???');
  const [currentId, setCurrentId] = useState<string>('');
  const [isDone, setIsDone] = useState(false);
  const timeoutRef = useRef<any>(null);

  useEffect(() => {
    if (!eligibleStudents || eligibleStudents.length === 0 || !finalWinner) {
      return;
    }

    const startTime = Date.now();
    const totalDurationMs = durationSeconds * 1000;
    const namesPool = eligibleStudents.map((s) => ({ name: s['Student Name'], id: s.StudentID }));

    if (namesPool.length === 0) {
      namesPool.push({ name: finalWinner['Student Name'], id: finalWinner.StudentID });
    }

    let speed = 20; // Initial rapid speed in ms

    const cycle = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / totalDurationMs, 1);

      if (progress >= 1) {
        // Animation finished -> land on final winner
        setCurrentName(finalWinner['Student Name']);
        setCurrentId(finalWinner.StudentID);
        setIsDone(true);
        if (enableSound) soundManager.playTick();
        setTimeout(() => {
          onAnimationComplete();
        }, 600);
        return;
      }

      // Pick random student name for visual spin
      const randomIdx = Math.floor(Math.random() * namesPool.length);
      const picked = namesPool[randomIdx];
      setCurrentName(picked.name);
      setCurrentId(picked.id);

      if (enableSound) {
        soundManager.playTick();
      }

      // Decelerate non-linearly near the end
      // Speed starts around 40ms and increases to ~300ms near completion
      speed = 40 + Math.pow(progress, 2.5) * 320;

      timeoutRef.current = setTimeout(cycle, speed);
    };

    cycle();

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [eligibleStudents, finalWinner, durationSeconds, enableSound]);

  return (
    <div className="flex flex-col items-center justify-center p-8 sm:p-12 my-8 bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl border-2 border-indigo-500/30 shadow-2xl relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent animate-pulse" />

      {/* Header Badge */}
      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 font-bold text-xs uppercase tracking-widest mb-6">
        <Dices className="w-4 h-4 text-amber-400 animate-spin" />
        <span>{getTranslation(currentLang, 'drawingInProgress')}</span>
      </div>

      {/* Main Spinning Display Box */}
      <div className="w-full max-w-lg bg-slate-900/90 border-2 border-indigo-500/50 rounded-2xl p-6 sm:p-10 shadow-[0_0_50px_rgba(99,102,241,0.25)] text-center relative backdrop-blur-md">
        <div className="text-xs font-semibold text-slate-400 mb-2 font-mono">
          {currentId ? `[ ${currentId} ]` : '[ SELECTING... ]'}
        </div>

        <div className="text-3xl sm:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-200 to-yellow-400 py-3 min-h-[70px] flex items-center justify-center">
          {currentName}
        </div>

        {/* Decorative Particles */}
        <div className="flex justify-center gap-2 mt-4">
          <Sparkles className="w-5 h-5 text-amber-400 animate-bounce" />
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <Sparkles className="w-5 h-5 text-emerald-400 animate-bounce" />
        </div>
      </div>

      <p className="text-xs text-indigo-300/80 mt-6 font-medium text-center">
        {currentLang === 'km'
          ? 'ប្រព័ន្ធកំពុងជ្រើសរើសសិស្សដោយចៃដន្យយ៉ាងមានសុវត្ថិភាព...'
          : 'Random student selection in progress...'}
      </p>
    </div>
  );
};
