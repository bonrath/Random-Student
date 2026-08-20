import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Winner, Scholarship, Language } from '../types';
import { getTranslation } from '../translations';
import { api } from '../services/api';
import { CouponCard } from './CouponCard';
import {
  X,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  Phone,
  Trophy,
  Ticket,
  Printer,
  RotateCcw,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

interface CouponCheckerModalProps {
  isOpen: boolean;
  onClose: () => void;
  winners: Winner[];
  scholarships: Scholarship[];
  currentLang: Language;
  onWinnerClaimUpdated?: (updatedWinner: Winner) => void;
  initialQuery?: string;
}

export const CouponCheckerModal: React.FC<CouponCheckerModalProps> = ({
  isOpen,
  onClose,
  winners,
  scholarships,
  currentLang,
  onWinnerClaimUpdated,
  initialQuery = '',
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [activeWinner, setActiveWinner] = useState<Winner | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showCouponCard, setShowCouponCard] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery);
      if (initialQuery) {
        handleSearch(initialQuery);
      } else {
        setActiveWinner(null);
        setHasSearched(false);
        setFeedbackMsg(null);
      }
    }
  }, [isOpen, initialQuery]);

  const handleSearch = (searchQuery: string) => {
    const q = String(searchQuery ?? '').trim();
    if (!q) {
      setActiveWinner(null);
      setHasSearched(false);
      setFeedbackMsg(null);
      return;
    }

    setHasSearched(true);
    setFeedbackMsg(null);

    const res = api.verifyCouponOrStudent(q);
    if (res.found && res.winner) {
      // Find matching scholarship if any
      setActiveWinner(res.winner);
    } else {
      setActiveWinner(null);
    }
  };

  const handleToggleClaim = async () => {
    if (!activeWinner) return;

    try {
      setIsUpdating(true);
      const nextStatus: 'Yes' | 'No' = activeWinner.Claimed === 'Yes' ? 'No' : 'Yes';
      const res = await api.toggleWinnerClaimed(
        activeWinner.DrawID,
        nextStatus,
        'Staff Admin',
        `Verified via Coupon Scanner on ${new Date().toLocaleDateString()}`
      );

      if (res.success && res.data) {
        const updated = res.data;
        setActiveWinner(updated);
        setFeedbackMsg({
          type: nextStatus === 'Yes' ? 'success' : 'info',
          text:
            nextStatus === 'Yes'
              ? getTranslation(currentLang, 'rewardClaimSuccess')
              : getTranslation(currentLang, 'rewardUnclaimSuccess'),
        });

        if (onWinnerClaimUpdated) {
          onWinnerClaimUpdated(updated);
        }
      }
    } catch (e) {
      console.error('Failed to toggle claim status', e);
      setFeedbackMsg({
        type: 'error',
        text: 'Failed to update claim status.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const matchedScholarship = activeWinner
    ? scholarships.find((s) => s.ScholarshipID === activeWinner.ScholarshipID) || null
    : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto print:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0"
          />

          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-white rounded-xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative z-10 my-6 space-y-6"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-100">
                  <Ticket className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                    {getTranslation(currentLang, 'couponCheckerTitle')}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {getTranslation(currentLang, 'couponCheckerSubtitle')}
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scanner / Search Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSearch(query);
              }}
              className="space-y-2"
            >
              <label className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-600">
                {getTranslation(currentLang, 'enterCouponOrStudentId')}
              </label>
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (e.target.value.trim().length >= 3) {
                      handleSearch(e.target.value);
                    }
                  }}
                  placeholder="e.g. REF-STU-001-01, STU-001, 012345678, Chan..."
                  className="w-full pl-10 pr-24 py-3 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                />
                <div className="absolute right-2 flex items-center gap-1">
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setActiveWinner(null);
                        setHasSearched(false);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-mono font-bold text-xs rounded-md uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Search
                  </button>
                </div>
              </div>
            </form>

            {/* Feedback Alert */}
            {feedbackMsg && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 rounded-lg text-xs font-mono font-bold flex items-center gap-2 ${
                  feedbackMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : feedbackMsg.type === 'error'
                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                    : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedbackMsg.text}</span>
              </motion.div>
            )}

            {/* Winner Verification Result Card */}
            {activeWinner ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`rounded-xl border p-5 space-y-4 transition-all ${
                  activeWinner.Claimed === 'Yes'
                    ? 'bg-emerald-50/50 border-emerald-300'
                    : 'bg-amber-50/50 border-amber-300'
                }`}
              >
                {/* Status Header Banner */}
                <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-200/80">
                  <div className="flex items-center gap-2">
                    {activeWinner.Claimed === 'Yes' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full text-xs font-mono font-bold uppercase tracking-wider">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        {getTranslation(currentLang, 'claimed')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-xs font-mono font-bold uppercase tracking-wider animate-pulse">
                        <AlertCircle className="w-4 h-4 text-amber-600" />
                        {getTranslation(currentLang, 'unclaimed')}
                      </span>
                    )}
                  </div>

                  <span className="text-xs font-mono text-slate-500">
                    CODE:{' '}
                    <strong className="text-slate-800">
                      REF-{activeWinner.StudentID.toUpperCase()}-{activeWinner.DrawID ? activeWinner.DrawID.slice(-2) : '01'}
                    </strong>
                  </span>
                </div>

                {/* Winner Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                    <div className="text-slate-400 font-mono text-[10px] uppercase">
                      {getTranslation(currentLang, 'studentName')}
                    </div>
                    <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-indigo-500" />
                      <span>{activeWinner['Student Name']}</span>
                    </div>
                    <div className="font-mono text-indigo-600 font-bold text-xs">
                      ID: {activeWinner.StudentID}
                    </div>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                    <div className="text-slate-400 font-mono text-[10px] uppercase">
                      {getTranslation(currentLang, 'scholarships')}
                    </div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5 truncate">
                      <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{activeWinner['Scholarship Name']}</span>
                    </div>
                    <div className="font-mono font-black text-amber-600 text-xs">
                      PRIZE: {activeWinner.Prize}
                    </div>
                  </div>

                  {activeWinner.Phone && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                      <div className="text-slate-400 font-mono text-[10px] uppercase">
                        {getTranslation(currentLang, 'phone')}
                      </div>
                      <div className="font-mono text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{activeWinner.Phone}</span>
                      </div>
                    </div>
                  )}

                  <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                    <div className="text-slate-400 font-mono text-[10px] uppercase">
                      {getTranslation(currentLang, 'drawDate')}
                    </div>
                    <div className="font-mono text-xs text-slate-700 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {activeWinner.DrawDate} {activeWinner.DrawTime}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Claim Timestamp Info if claimed */}
                {activeWinner.Claimed === 'Yes' && activeWinner.ClaimedDate && (
                  <div className="p-3 bg-emerald-100/60 border border-emerald-200 rounded-lg text-xs font-mono text-emerald-900 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        {getTranslation(currentLang, 'claimedAt')}:{' '}
                        <strong>
                          {activeWinner.ClaimedDate} {activeWinner.ClaimedTime || ''}
                        </strong>
                      </span>
                    </div>
                    {activeWinner.ClaimedBy && (
                      <span className="text-[11px] text-emerald-700">
                        {getTranslation(currentLang, 'claimedBy')}: {activeWinner.ClaimedBy}
                      </span>
                    )}
                  </div>
                )}

                {/* Primary Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCouponCard(!showCouponCard)}
                    className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5 text-slate-500" />
                    <span>{showCouponCard ? 'Hide Coupon Card' : getTranslation(currentLang, 'viewCouponCard')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={handleToggleClaim}
                    className={`px-5 py-2.5 rounded-lg text-xs font-mono font-bold uppercase tracking-wider transition-all flex items-center gap-2 shadow-xs cursor-pointer ${
                      activeWinner.Claimed === 'Yes'
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                    }`}
                  >
                    {activeWinner.Claimed === 'Yes' ? (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        <span>{getTranslation(currentLang, 'markAsUnclaimed')}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{getTranslation(currentLang, 'markAsClaimed')}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Optional Preview Coupon Card Accordion */}
                {showCouponCard && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="pt-3 border-t border-slate-200 overflow-hidden"
                  >
                    <div className="flex justify-center p-2 bg-slate-900 rounded-xl">
                      <CouponCard
                        winner={activeWinner}
                        scholarship={matchedScholarship}
                        isCompact={true}
                        bgCutoutColor="bg-slate-900"
                      />
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ) : hasSearched ? (
              /* No Result State */
              <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-center space-y-2">
                <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
                <h4 className="font-bold text-rose-900 text-sm">
                  {getTranslation(currentLang, 'couponNotFound')}
                </h4>
                <p className="text-xs text-rose-700 font-mono">
                  No winning scholarship record matched "{query}". Please check the Student ID or Coupon Code.
                </p>
              </div>
            ) : (
              /* Helpful Instructions & Recent Winner Quick Selection */
              <div className="space-y-3 pt-2">
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                  Recent Winners for Quick Check ({winners.slice(0, 4).length})
                </div>

                {winners.length === 0 ? (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-400 text-center">
                    No winners recorded yet in this system.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {winners.slice(0, 4).map((w, idx) => (
                      <button
                        key={w.DrawID ? `${w.DrawID}-${idx}` : idx}
                        type="button"
                        onClick={() => {
                          setQuery(w.StudentID);
                          setActiveWinner(w);
                          setHasSearched(true);
                          setFeedbackMsg(null);
                        }}
                        className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left transition-all flex items-center justify-between group cursor-pointer"
                      >
                        <div className="truncate pr-2">
                          <div className="font-bold text-slate-800 text-xs truncate">
                            {w['Student Name']}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {w.StudentID} · {w.Prize}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                              w.Claimed === 'Yes'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {w.Claimed === 'Yes' ? 'Claimed' : 'Pending'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
