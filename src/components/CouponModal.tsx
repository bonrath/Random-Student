import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toPng } from 'html-to-image';
import { Winner, Scholarship, Language } from '../types';
import { getTranslation } from '../translations';
import { api } from '../services/api';
import { CouponCard, CouponData } from './CouponCard';
import {
  X,
  Download,
  Printer,
  Copy,
  Check,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface CouponModalProps {
  winner?: Winner | null;
  winners?: Winner[];
  scholarship?: Scholarship | null;
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  onWinnerClaimUpdated?: (updatedWinner: Winner) => void;
}

export const CouponModal: React.FC<CouponModalProps> = ({
  winner,
  winners = [],
  scholarship,
  isOpen,
  onClose,
  currentLang,
  onWinnerClaimUpdated,
}) => {
  // If multiple winners are provided, maintain active index
  const [activeList, setActiveList] = useState<Winner[]>([]);
  const activeWinnersList = winners.length > 0 ? (activeList.length ? activeList : winners) : winner ? [winner] : [];
  const [currentIndex, setCurrentIndex] = useState(0);

  const activeWinner = activeWinnersList[currentIndex] || null;

  // Customization Form State
  const [customData, setCustomData] = useState<CouponData>({
    schoolName: 'Master-IT School',
    headerTitle: 'Live SCHOLARSHIP · ឡាយអាហារូបករណ៍',
    locationNotes: 'Battambang',
    footerNote: 'មួយកូប៊ុន/សិស្ស',
    validUntil: '',
    couponCode: '',
  });

  const [showSettings, setShowSettings] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isUpdatingClaim, setIsUpdatingClaim] = useState(false);

  const couponRef = useRef<HTMLDivElement>(null);

  const currentCode = activeWinner
    ? customData.couponCode ||
      `REF-${activeWinner.StudentID.toUpperCase()}-${activeWinner.DrawID ? activeWinner.DrawID.slice(-2) : '01'}`
    : '';

  const handleToggleClaimStatus = async () => {
    if (!activeWinner) return;
    try {
      setIsUpdatingClaim(true);
      const nextStatus: 'Yes' | 'No' = activeWinner.Claimed === 'Yes' ? 'No' : 'Yes';
      const res = await api.toggleWinnerClaimed(activeWinner.DrawID, nextStatus, 'Staff Admin');
      if (res.success && res.data) {
        const updated = res.data;
        if (winners.length > 0) {
          const newList = (activeList.length ? activeList : winners).map((w, idx) =>
            idx === currentIndex ? updated : w
          );
          setActiveList(newList);
        }
        if (onWinnerClaimUpdated) {
          onWinnerClaimUpdated(updated);
        }
      }
    } catch (e) {
      console.error('Failed to update winner claim status', e);
    } finally {
      setIsUpdatingClaim(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (e) {
      console.error('Failed to copy coupon code', e);
    }
  };

  const handleDownloadPng = async () => {
    const cardEl = document.getElementById('winner-coupon-card');
    if (!cardEl || !activeWinner) return;

    try {
      setIsDownloading(true);
      const dataUrl = await toPng(cardEl, {
        quality: 0.98,
        pixelRatio: 3, // High DPI download
        cacheBust: true,
        skipFonts: true,
      });

      const link = document.createElement('a');
      link.download = `Coupon_${activeWinner.StudentID}_${currentCode}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate coupon PNG:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <AnimatePresence>
      {isOpen && activeWinner && (
        <div key="coupon-modal-root" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
          {/* Backdrop click to close */}
          <motion.div
            key="coupon-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 print:hidden"
          />

          {/* Main Modal Container */}
          <motion.div
            key="coupon-modal-container"
            initial={{ scale: 0.9, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-slate-900 text-white rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-800 relative z-10 my-6 print:border-none print:shadow-none print:bg-white print:p-0"
          >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 print:hidden">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/20">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                  <span>{getTranslation(currentLang, 'generateCoupon')}</span>
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  {activeWinnersList.length > 1
                    ? `CARD ${currentIndex + 1} OF ${activeWinnersList.length}`
                    : `STUDENT: ${activeWinner['Student Name']} (${activeWinner.StudentID})`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className={`p-2 rounded-lg border text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
                  showSettings
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                }`}
                title={getTranslation(currentLang, 'customizeCoupon')}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline">{getTranslation(currentLang, 'customizeCoupon')}</span>
              </button>

              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                aria-label="Close Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Customization Drawer Form */}
          {showSettings && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-4 p-4 bg-slate-950/80 rounded-xl border border-slate-800 text-xs space-y-3 font-mono print:hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">
                    {getTranslation(currentLang, 'schoolName')}
                  </label>
                  <input
                    type="text"
                    value={customData.schoolName || ''}
                    onChange={(e) => setCustomData({ ...customData, schoolName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-md text-white focus:border-indigo-500 focus:outline-none"
                    placeholder="Master-IT School"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">
                    {getTranslation(currentLang, 'couponCode')}
                  </label>
                  <input
                    type="text"
                    value={customData.couponCode || ''}
                    onChange={(e) => setCustomData({ ...customData, couponCode: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-md text-amber-400 font-bold focus:border-indigo-500 focus:outline-none"
                    placeholder={`REF-${activeWinner.StudentID}-01`}
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">
                    {getTranslation(currentLang, 'validUntil')}
                  </label>
                  <input
                    type="text"
                    value={customData.validUntil || ''}
                    onChange={(e) => setCustomData({ ...customData, validUntil: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-md text-white focus:border-indigo-500 focus:outline-none"
                    placeholder="10/09/2026"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">
                    {getTranslation(currentLang, 'locationNotes')}
                  </label>
                  <input
                    type="text"
                    value={customData.locationNotes || ''}
                    onChange={(e) => setCustomData({ ...customData, locationNotes: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-md text-white focus:border-indigo-500 focus:outline-none"
                    placeholder="Battambang"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">
                    Discount / Prize Value (e.g. 50% OFF)
                  </label>
                  <input
                    type="text"
                    value={customData.discountDisplay ?? (activeWinner?.Prize || scholarship?.Prize || '50% OFF')}
                    onChange={(e) => setCustomData({ ...customData, discountDisplay: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-md text-amber-400 font-bold focus:border-indigo-500 focus:outline-none"
                    placeholder="50% OFF"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* Center Coupon Visual Area */}
          <div className="my-6 flex flex-col items-center justify-center relative print:my-0">
            {/* Pagination controls for batch coupons */}
            {activeWinnersList.length > 1 && (
              <div className="w-full flex items-center justify-between mb-3 text-xs font-mono text-slate-400 print:hidden">
                <button
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>

                <span>
                  Winner {currentIndex + 1} of {activeWinnersList.length}
                </span>

                <button
                  disabled={currentIndex === activeWinnersList.length - 1}
                  onClick={() => setCurrentIndex((prev) => Math.min(activeWinnersList.length - 1, prev + 1))}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 rounded-lg flex items-center gap-1 transition-colors"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* The Printable Coupon Card Container */}
            <div ref={couponRef} className="w-full flex justify-center p-2">
              <CouponCard
                winner={activeWinner}
                scholarship={scholarship}
                customData={customData}
                bgCutoutColor="bg-slate-900 print:bg-white"
              />
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCopyCode}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold rounded-xl border border-slate-700 transition-all flex items-center gap-2 cursor-pointer"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
                <span>{isCopied ? getTranslation(currentLang, 'codeCopied') : getTranslation(currentLang, 'copyCouponCode')}</span>
              </button>

              {/* One-Click Reward Pick Up Toggle */}
              <button
                onClick={handleToggleClaimStatus}
                disabled={isUpdatingClaim}
                className={`px-3.5 py-2 text-xs font-mono font-bold rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-sm ${
                  activeWinner.Claimed === 'Yes'
                    ? 'bg-emerald-950/70 hover:bg-rose-950/60 text-emerald-300 hover:text-rose-300 border-emerald-700 hover:border-rose-700'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400'
                }`}
                title={
                  activeWinner.Claimed === 'Yes'
                    ? `${getTranslation(currentLang, 'claimed')}: ${activeWinner.ClaimedDate || ''} (Click to Revert)`
                    : getTranslation(currentLang, 'markAsClaimed')
                }
              >
                {activeWinner.Claimed === 'Yes' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{getTranslation(currentLang, 'claimed')}</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-slate-950 shrink-0" />
                    <span>{getTranslation(currentLang, 'markAsClaimed')}</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={handlePrint}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-mono font-bold text-xs rounded-xl border border-slate-700 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-300" />
                <span>{getTranslation(currentLang, 'printCoupon')}</span>
              </button>

              <button
                onClick={handleDownloadPng}
                disabled={isDownloading}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-mono font-bold text-xs rounded-xl transition-all shadow-lg shadow-indigo-600/30 flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isDownloading ? 'Generating...' : getTranslation(currentLang, 'downloadCoupon')}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
};
