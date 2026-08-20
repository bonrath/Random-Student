import React, { useEffect, useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';
import { Winner, Language } from '../types';
import { getTranslation } from '../translations';
import { soundManager } from '../services/audio';
import { X, ChevronRight, RotateCcw, Sparkles, Ticket } from 'lucide-react';
import { CouponModal } from './CouponModal';

interface WinnerModalProps {
  winner: Winner | null;
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  enableSound?: boolean;
  enableConfetti?: boolean;
  onNextWinner?: () => void;
  hasMoreWinners?: boolean;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  winner,
  isOpen,
  onClose,
  currentLang,
  enableSound = true,
  enableConfetti = true,
  onNextWinner,
  hasMoreWinners = false,
}) => {
  const [boxState, setBoxState] = useState<'shaking' | 'open'>('open');
  const [isCouponOpen, setIsCouponOpen] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const triggerConfetti = () => {
    if (!enableConfetti) return;

    // Center main burst explosion
    confetti({
      particleCount: 130,
      spread: 130,
      startVelocity: 50,
      origin: { y: 0.5 },
      colors: ['#ff4d4d', '#ffb703', '#2a9d8f', '#e76f51', '#457b9d', '#9c27b0', '#ffffff', '#ffd700'],
      zIndex: 9999,
    });

    // Left explosion blast
    confetti({
      particleCount: 70,
      angle: 60,
      spread: 80,
      startVelocity: 45,
      origin: { x: 0.1, y: 0.55 },
      colors: ['#ff4d4d', '#ffb703', '#2a9d8f', '#e76f51', '#9c27b0', '#ffd700'],
      zIndex: 9999,
    });

    // Right explosion blast
    confetti({
      particleCount: 70,
      angle: 120,
      spread: 80,
      startVelocity: 45,
      origin: { x: 0.9, y: 0.55 },
      colors: ['#ff4d4d', '#ffb703', '#2a9d8f', '#e76f51', '#9c27b0', '#ffd700'],
      zIndex: 9999,
    });

    const duration = 2.5 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 35, spread: 360, ticks: 70, zIndex: 9999 };

    const interval: any = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        return clearInterval(interval);
      }
      const particleCount = 35 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: 0.2, y: 0.4 },
        colors: ['#ff4d4d', '#ffb703', '#2a9d8f', '#e76f51', '#457b9d', '#9c27b0'],
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: 0.8, y: 0.4 },
        colors: ['#ff4d4d', '#ffb703', '#2a9d8f', '#e76f51', '#457b9d', '#9c27b0'],
      });
    }, 250);
  };

  const startAnimationSequence = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setBoxState('open');
    if (enableSound) {
      soundManager.playWinnerFanfare();
    }
    triggerConfetti();
  };

  useEffect(() => {
    if (isOpen && winner) {
      startAnimationSequence();
    } else {
      setBoxState('open');
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isOpen, winner]);

  return (
    <AnimatePresence>
      {isOpen && winner && (
        <div key="winner-modal-root" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs overflow-y-auto">
          {/* Backdrop click to close */}
          <motion.div
            key="winner-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0"
          />

          {/* Container Modal */}
          <motion.div
            key="winner-modal-container"
            initial={{ scale: 0.8, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-white rounded-2xl max-w-md w-full p-6 pt-10 sm:p-8 sm:pt-12 shadow-2xl border border-slate-100 text-center relative overflow-hidden z-10 my-6"
          >
          {/* Top Right Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-all z-20 cursor-pointer"
            aria-label="Close Winner Dialog"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Interactive Gift Box Animation Area */}
          <div
            onClick={startAnimationSequence}
            className="relative mx-auto mt-6 mb-2 w-full max-w-xs flex flex-col items-center cursor-pointer group select-none"
            title="ចុចដើម្បីបើកប្រអប់ម្ដងទៀត (Click to replay surprise)"
          >
            {/* ROTATING RADIAL LIGHT RAY AURA */}
            {boxState === 'open' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: [0.3, 0.6, 0.3], scale: [0.9, 1.15, 0.9], rotate: [0, 360] }}
                transition={{
                  rotate: { duration: 16, repeat: Infinity, ease: 'linear' },
                  opacity: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                  scale: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-amber-200/40 rounded-full blur-2xl pointer-events-none z-0"
              />
            )}

            {/* FLOATING GIFT BOX LID */}
            <motion.div
              key={`lid-${boxState}`}
              initial={
                boxState === 'shaking'
                  ? { y: 0, rotate: 0 }
                  : { y: 0, rotate: 0, scale: 1 }
              }
              animate={
                boxState === 'shaking'
                  ? {
                      y: [0, -5, 0, -8, 0],
                      rotate: [0, -6, 6, -8, 8, 0],
                      scale: [1, 1.04, 0.96, 1.04, 1],
                    }
                  : {
                      y: [-40, -46, -40],
                      rotate: [-18, -12, -18],
                      x: [-8, -4, -8],
                      scale: [1.06, 1.1, 1.06],
                    }
              }
              transition={
                boxState === 'shaking'
                  ? { duration: 0.35, repeat: Infinity, ease: 'easeInOut' }
                  : {
                      y: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' },
                      rotate: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' },
                      x: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
                      scale: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' },
                    }
              }
              className="relative z-20 -mb-8 filter drop-shadow-lg"
            >
              <svg width="150" height="75" viewBox="0 0 140 70" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="lidTopGrad" x1="20" y1="20" x2="120" y2="40" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FF6B6B" />
                    <stop offset="50%" stopColor="#EE2B2B" />
                    <stop offset="100%" stopColor="#C62828" />
                  </linearGradient>
                  <linearGradient id="lidLeftGrad" x1="15" y1="30" x2="70" y2="50" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FF4D4D" />
                    <stop offset="100%" stopColor="#D32F2F" />
                  </linearGradient>
                  <linearGradient id="lidRightGrad" x1="70" y1="50" x2="125" y2="30" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#C62828" />
                    <stop offset="100%" stopColor="#8E0000" />
                  </linearGradient>
                  <linearGradient id="goldRibbonGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFF176" />
                    <stop offset="40%" stopColor="#FFC107" />
                    <stop offset="100%" stopColor="#FF8F00" />
                  </linearGradient>
                  <linearGradient id="goldRibbonDark" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFB300" />
                    <stop offset="100%" stopColor="#E65100" />
                  </linearGradient>
                </defs>

                {/* Plush Bow Back Shadows */}
                <path d="M42 22C30 8 40 0 56 12C62 16 68 22 70 24C72 22 78 16 84 12C100 0 110 8 98 22C90 30 70 24 70 24C70 24 50 30 42 22Z" fill="url(#goldRibbonDark)" opacity="0.9" />
                
                {/* Bow Loops Main */}
                <path d="M44 20C34 6 42 2 56 14C62 18 68 22 70 22C70 22 52 26 44 20Z" fill="url(#goldRibbonGrad)" />
                <path d="M96 20C106 6 98 2 84 14C78 18 72 22 70 22C70 22 88 26 96 20Z" fill="url(#goldRibbonGrad)" />
                
                {/* Bow Inner Highlights */}
                <path d="M48 18C40 8 45 4 54 13C57 16 60 19 62 20C60 19 54 18 48 18Z" fill="#FFFDE7" />
                <path d="M92 18C100 8 95 4 86 13C83 16 80 19 78 20C80 19 86 18 92 18Z" fill="#FFFDE7" />

                {/* Center Bow Knot */}
                <ellipse cx="70" cy="22" rx="7" ry="6" fill="url(#goldRibbonGrad)" stroke="#FF8F00" strokeWidth="1" />
                <circle cx="68" cy="20" r="2" fill="#FFFDE7" />

                {/* Box Lid Top */}
                <path d="M12 28L70 18L128 28L70 38L12 28Z" fill="url(#lidTopGrad)" />
                
                {/* Box Lid Front Left Rim */}
                <path d="M12 28L70 38V47L12 37V28Z" fill="url(#lidLeftGrad)" />
                
                {/* Box Lid Front Right Rim */}
                <path d="M70 38L128 28V37L70 47V38Z" fill="url(#lidRightGrad)" />

                {/* Gold Ribbon Wrapping Lid Top */}
                <path d="M60 23.5L70 21.8L80 23.5L70 25.2L60 23.5Z" fill="url(#goldRibbonGrad)" />
                <path d="M60 23.5L70 25.2V47L60 45.3V23.5Z" fill="url(#goldRibbonGrad)" />
                <path d="M70 25.2L80 23.5V45.3L70 47V25.2Z" fill="url(#goldRibbonDark)" />

                {/* Specular Highlight Lines for 3D Gloss */}
                <path d="M14 28.5L69 38" stroke="#FF9999" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
                <path d="M70 19L126 28.5" stroke="#FFAAAA" strokeWidth="1" strokeLinecap="round" opacity="0.5" />
              </svg>
            </motion.div>

            {/* Confetti streamers & sparkles around the card (Looping) */}
            {boxState === 'open' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 pointer-events-none z-0"
              >
                {/* Floating Animated Sparkles */}
                <motion.div
                  animate={{
                    y: [0, -10, 0],
                    scale: [0.8, 1.25, 0.8],
                    rotate: [0, 180, 360],
                  }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute top-2 left-4 text-amber-400 text-lg"
                >
                  ✨
                </motion.div>

                <motion.div
                  animate={{
                    y: [0, -12, 0],
                    scale: [1, 1.3, 1],
                    rotate: [360, 180, 0],
                  }}
                  transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                  className="absolute top-8 right-6 text-indigo-400 text-base"
                >
                  🌟
                </motion.div>

                <motion.div
                  animate={{
                    y: [0, -8, 0],
                    scale: [0.9, 1.2, 0.9],
                  }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                  className="absolute bottom-20 left-2 text-emerald-400 text-sm"
                >
                  ✨
                </motion.div>

                {/* Streamer SVGs */}
                <svg className="absolute -top-1 left-2 w-8 h-12" viewBox="0 0 30 50" fill="none">
                  <path d="M5 5Q20 15 10 25T20 45" stroke="#FF5252" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
                <svg className="absolute top-1 right-4 w-8 h-10" viewBox="0 0 30 40" fill="none">
                  <path d="M20 2C10 8 25 15 15 25C5 35 20 38 18 40" stroke="#E53935" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
                <svg className="absolute top-10 right-1 w-6 h-8" viewBox="0 0 25 35" fill="none">
                  <path d="M5 2C18 10 2 20 15 32" stroke="#7CB342" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
                <svg className="absolute top-28 right-0 w-8 h-12" viewBox="0 0 30 40" fill="none">
                  <path d="M25 5C10 12 28 22 12 38" stroke="#00897B" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
                <svg className="absolute bottom-16 -left-2 w-10 h-10" viewBox="0 0 40 40" fill="none">
                  <path d="M5 10Q25 15 15 28T35 35" stroke="#42A5F5" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
              </motion.div>
            )}

            {/* SPEECH BUBBLE CARD WITH WINNER NAME (EMERGES FROM BOX AND FLOATS) */}
            <AnimatePresence>
              {boxState === 'open' && (
                <motion.div
                  key="winner-card"
                  initial={{ scale: 0, opacity: 0, y: 40 }}
                  animate={{
                    scale: 1,
                    opacity: 1,
                    y: [0, -8, 0],
                    rotate: [0, 1.2, -1.2, 0],
                  }}
                  exit={{ scale: 0, opacity: 0, y: 40 }}
                  transition={{
                    y: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' },
                    rotate: { duration: 4.0, repeat: Infinity, ease: 'easeInOut' },
                    scale: { type: 'spring', damping: 14, stiffness: 180 },
                    opacity: { duration: 0.3 },
                  }}
                  className="relative z-10 w-full bg-[#fde8e8] border border-red-100/60 rounded-2xl p-6 sm:p-8 shadow-md flex flex-col items-center justify-center my-1"
                >
                  <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-wide text-center leading-relaxed font-sans">
                    {winner['Student Name']}
                  </h3>

                  {/* Pointer tail pointing down to box */}
                  <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[12px] border-t-[#fde8e8]" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* GIFT BOX BOTTOM BASE */}
            <motion.div
              animate={
                boxState === 'shaking'
                  ? {
                      x: [0, -3, 3, -4, 4, -2, 2, 0],
                      scale: [1, 1.02, 0.98, 1.03, 1],
                    }
                  : {
                      scale: [1, 1.05, 1],
                      y: [0, 2, 0],
                    }
              }
              transition={
                boxState === 'shaking'
                  ? { duration: 0.95, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
              }
              className="relative z-10 mt-1 transform group-hover:scale-105 transition-transform duration-300 filter drop-shadow-xl"
            >
              <svg width="150" height="105" viewBox="0 0 140 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="baseLeftGrad" x1="15" y1="15" x2="70" y2="85" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FF4D4D" />
                    <stop offset="50%" stopColor="#E53935" />
                    <stop offset="100%" stopColor="#C62828" />
                  </linearGradient>
                  <linearGradient id="baseRightGrad" x1="70" y1="15" x2="125" y2="85" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#D32F2F" />
                    <stop offset="50%" stopColor="#B71C1C" />
                    <stop offset="100%" stopColor="#8E0000" />
                  </linearGradient>
                  <linearGradient id="boxInnerGrad" x1="20" y1="10" x2="120" y2="25" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#5D0000" />
                    <stop offset="100%" stopColor="#2A0000" />
                  </linearGradient>
                  <linearGradient id="goldRibbonLeft" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFE082" />
                    <stop offset="50%" stopColor="#FFB300" />
                    <stop offset="100%" stopColor="#FF8F00" />
                  </linearGradient>
                  <linearGradient id="goldRibbonRight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFC107" />
                    <stop offset="50%" stopColor="#FF8F00" />
                    <stop offset="100%" stopColor="#E65100" />
                  </linearGradient>
                  <radialGradient id="boxShadow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#000000" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Ground Shadow */}
                <ellipse cx="70" cy="92" rx="52" ry="8" fill="url(#boxShadow)" />

                {/* Box Interior Shadow */}
                <path d="M18 16L70 26L122 16L70 6L18 16Z" fill="url(#boxInnerGrad)" />
                
                {/* Front Left Face */}
                <path d="M18 16L70 26V88L18 78V16Z" fill="url(#baseLeftGrad)" />
                
                {/* Front Right Face */}
                <path d="M70 26L122 16V78L70 88V26Z" fill="url(#baseRightGrad)" />
                
                {/* Vertical Gold Ribbon Left */}
                <path d="M38 20L48 22V83L38 81V20Z" fill="url(#goldRibbonLeft)" />
                
                {/* Vertical Gold Ribbon Right */}
                <path d="M92 22L102 20V81L92 83V22Z" fill="url(#goldRibbonRight)" />

                {/* Corner Edge Highlights */}
                <path d="M70 26V88" stroke="#FF8888" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
                <path d="M19 17L69 26.5" stroke="#FFAAAA" strokeWidth="1" opacity="0.4" />
              </svg>
            </motion.div>

            {/* Replay indicator hint */}
            <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-red-500 transition-colors">
              <RotateCcw className="w-3 h-3" />
              <span>{currentLang === 'km' ? 'ចុចប្រអប់ដើម្បីបើកឡើងវិញ' : 'Click box to replay'}</span>
            </div>
          </div>

          {/* Text below gift box */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={boxState === 'open' ? { opacity: 1, y: 0 } : { opacity: 0, y: 15 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="mt-2 mb-4 space-y-1"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center justify-center gap-2">
              <span>{currentLang === 'km' ? 'អបអរសាទរ' : 'Congratulations'}</span>
              <span className="text-2xl animate-bounce">😳 🎉</span>
            </h2>

            <p className="text-base sm:text-lg font-bold text-slate-900 font-sans">
              {currentLang === 'km' ? 'លេខទូរស័ព្ទអ្នកឈ្នះ:' : 'Winner Phone:'}{' '}
              <span className="font-mono text-slate-800">{winner.Phone || 'N/A'}</span>
            </p>
          </motion.div>

          {/* Additional Winner Details Pills */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={boxState === 'open' ? { opacity: 1, y: 0 } : { opacity: 0, y: 15 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono flex items-center justify-between mb-4 text-slate-700"
          >
            <div className="text-left">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                {getTranslation(currentLang, 'scholarship')}
              </span>
              <span className="font-bold text-slate-900">{winner['Scholarship Name']}</span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                {getTranslation(currentLang, 'prize')}
              </span>
              <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                {winner.Prize}
              </span>
            </div>
          </motion.div>

          {/* Coupon Generator Trigger */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={boxState === 'open' ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95 }}
            transition={{ delay: 0.35, duration: 0.3 }}
            className="mb-6"
          >
            <button
              onClick={() => setIsCouponOpen(true)}
              className="w-full bg-gradient-to-r from-[#0F223D] to-indigo-900 hover:from-slate-900 hover:to-indigo-950 text-white font-bold py-2.5 px-4 rounded-xl border border-indigo-700/50 shadow-md transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider cursor-pointer group"
            >
              <Ticket className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
              <span>{getTranslation(currentLang, 'generateCoupon')}</span>
            </button>
          </motion.div>

          {/* Footer Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={startAnimationSequence}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3 px-4 rounded-xl transition-all text-sm cursor-pointer flex items-center justify-center gap-2 border border-slate-200 shadow-xs active:scale-95"
              title="Restart explosion animation"
            >
              <RotateCcw className="w-4 h-4 text-red-500" />
              <span>{currentLang === 'km' ? 'សារឡើងវិញ' : 'Restart'}</span>
            </button>

            {hasMoreWinners && onNextWinner ? (
              <button
                onClick={onNextWinner}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 text-sm shadow-sm cursor-pointer active:scale-95"
              >
                <span>{getTranslation(currentLang, 'nextWinner')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl transition-all text-sm cursor-pointer active:scale-95"
              >
                {getTranslation(currentLang, 'close')}
              </button>
            )}
          </div>
        </motion.div>
      </div>
      )}

      {/* Coupon Modal */}
      <CouponModal
        winner={winner}
        isOpen={isCouponOpen}
        onClose={() => setIsCouponOpen(false)}
        currentLang={currentLang}
      />
    </AnimatePresence>
  );
};


