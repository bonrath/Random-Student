import React from 'react';
import { Winner, Scholarship } from '../types';

export interface CouponData {
  schoolName?: string;
  headerTitle?: string;
  subHeaderTitle?: string;
  couponCode?: string;
  validUntil?: string;
  locationNotes?: string;
  footerNote?: string;
  discountDisplay?: string;
  isClaimed?: boolean;
}

interface CouponCardProps {
  winner: Winner;
  scholarship?: Scholarship | null;
  customData?: CouponData;
  cardId?: string;
  bgCutoutColor?: string; // background color for the notch cutouts, e.g. 'bg-slate-900' or 'bg-slate-100' or 'bg-white'
  isCompact?: boolean;
}

export const CouponCard: React.FC<CouponCardProps> = ({
  winner,
  scholarship,
  customData = {} as CouponData,
  cardId = 'winner-coupon-card',
  bgCutoutColor = 'bg-slate-100',
  isCompact = false,
}) => {
  // Check if claimed
  const isWinnerClaimed = customData.isClaimed !== undefined ? customData.isClaimed : winner.Claimed === 'Yes';
  // Defaults
  const schoolName = customData.schoolName || 'Master-IT School';
  const headerTitle = customData.headerTitle || 'Live SCHOLARSHIP · ឡាយអាហារូបករណ៍';
  const locationNotes = customData.locationNotes || 'Battambang';
  const footerNote = customData.footerNote || 'មួយកូប៊ុន/សិស្ស';

  // Format Coupon Code (e.g. REF-DSF-01 or CPN-ST001-01)
  const autoCode = `REF-${winner.StudentID.toUpperCase()}-${winner.DrawID ? winner.DrawID.slice(-2) : '01'}`;
  const couponCode = customData.couponCode || autoCode;

  // Format Valid Until Date (default: 30 days from draw date or current date)
  const calculateDefaultValidUntil = () => {
    let baseDate = new Date();
    if (winner.DrawDate) {
      const parsed = new Date(winner.DrawDate);
      if (!isNaN(parsed.getTime())) baseDate = parsed;
    }
    // Add 30 days
    baseDate.setDate(baseDate.getDate() + 30);
    const day = String(baseDate.getDate()).padStart(2, '0');
    const month = String(baseDate.getMonth() + 1).padStart(2, '0');
    const year = baseDate.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const validUntil = customData.validUntil || calculateDefaultValidUntil();

  // Prize / Discount display logic
  const prizeStr = String(customData.discountDisplay || winner.Prize || scholarship?.Prize || '50% OFF');
  let discountMain = '50%';
  let discountSub = 'OFF';

  if (prizeStr.toLowerCase().includes('off')) {
    const parts = prizeStr.split(/off/i);
    discountMain = parts[0].trim() || '50%';
    discountSub = 'OFF';
  } else if (prizeStr.includes('%') || prizeStr.includes('$')) {
    discountMain = prizeStr.trim();
    discountSub = 'OFF';
  } else {
    discountMain = prizeStr.trim();
    discountSub = 'DISCOUNT';
  }

  return (
    <div
      id={cardId}
      className={`relative rounded-2xl overflow-hidden shadow-xl border border-slate-300 font-sans select-none transition-all ${
        isCompact ? 'max-w-md w-full' : 'max-w-2xl w-full'
      }`}
      style={{ backgroundColor: '#FAF7EE' }}
    >
      {/* Top Semi-circle Ticket Notch Cutout */}
      <div
        className={`absolute -top-3.5 left-[66%] -translate-x-1/2 w-7 h-7 rounded-full border border-slate-300/80 z-20 ${bgCutoutColor}`}
        style={{ boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.1)' }}
      />

      {/* Bottom Semi-circle Ticket Notch Cutout */}
      <div
        className={`absolute -bottom-3.5 left-[66%] -translate-x-1/2 w-7 h-7 rounded-full border border-slate-300/80 z-20 ${bgCutoutColor}`}
        style={{ boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)' }}
      />

      <div className="flex flex-row min-h-[260px] sm:min-h-[290px] relative">
        {/* ================= LEFT SECTION (MAIN TICKET) ================= */}
        <div className="w-[66%] p-5 sm:p-7 flex flex-col justify-between text-[#0F223D] bg-[#FAF7EE] relative">
          {/* Header Subtitle */}
          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-mono font-bold tracking-widest text-[#0F223D]/80 uppercase border-b border-slate-200/60 pb-2">
            <span>{headerTitle}</span>
          </div>

          {/* School Brand Row */}
          <div className="flex items-center gap-2.5 my-2">
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-[#0F223D] text-white font-bold rounded-lg flex items-center justify-center text-base sm:text-lg shadow-sm">
              M
            </div>
            <div className="font-extrabold text-base sm:text-xl tracking-tight text-[#0F223D]">
              {schoolName}
            </div>
          </div>

          {/* Hero Discount / Prize Display */}
          <div className="my-1">
            <div className="flex items-baseline">
              <span className="text-4xl sm:text-6xl font-black text-[#D97706] tracking-tight leading-none">
                {discountMain}
              </span>
              <span className="text-xl sm:text-2xl font-black text-[#0F223D] uppercase tracking-wider ml-[27px]">
                {discountSub}
              </span>
            </div>

            <div className="text-[10px] sm:text-xs font-semibold text-slate-600 mt-1">
              បញ្ចុះតម្លៃចុះឈ្មោះ ({winner['Scholarship Name'] || 'Scholarship'})
            </div>
          </div>

          {/* Instructions */}
          <div className="text-[8px] text-slate-700 leading-snug space-y-0.5 my-1">
            <p className="font-medium text-[#0F223D] text-[8px]">
              Show at registration for {prizeStr.toLowerCase().includes('off') ? prizeStr : `${prizeStr} off`}.{' '}
              <span className="font-normal text-slate-600">
                យកមកចុះឈ្មោះទទួលបានបញ្ចុះ {prizeStr.toLowerCase().includes('off') ? prizeStr : `${prizeStr} off`} ភ្លាមៗ។
              </span>
            </p>
          </div>

          {/* Footer Row */}
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500 pt-2 border-t border-slate-200/80 font-mono">
            <span>{locationNotes}</span>
            {isWinnerClaimed && (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded border border-emerald-300">
                ✓ បានទទួលរង្វាន់ {winner.ClaimedDate ? `(${winner.ClaimedDate})` : ''}
              </span>
            )}
          </div>

          {/* Claimed Stamp Overlay on Main Ticket */}
          {isWinnerClaimed && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 pointer-events-none z-10">
              <div className="border-4 border-dashed border-emerald-600/80 rounded-xl px-4 py-2 bg-emerald-500/10 backdrop-blur-[1px] text-center shadow-xs">
                <div className="text-emerald-700 font-black text-xs sm:text-base tracking-widest uppercase font-mono leading-none">
                  ✓ CLAIMED / ទទួលរួច
                </div>
                <div className="text-emerald-800 text-[9px] font-bold tracking-tight mt-0.5">
                  REWARD REDEEMED {winner.ClaimedDate ? `· ${winner.ClaimedDate}` : ''}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Vertical Dashed Line Divider */}
        <div className="absolute top-0 bottom-0 left-[66%] border-r-2 border-dashed border-slate-300/90 z-10" />

        {/* ================= RIGHT SECTION (TICKET STUB) ================= */}
        <div className="w-[34%] bg-[#0F223D] text-white p-4 sm:p-6 flex flex-col justify-between relative pl-5 sm:pl-7">
          {/* Top Label */}
          <div>
            <div className="text-[10px] sm:text-[11px] font-mono font-bold tracking-widest text-slate-300 uppercase">
              COUPON CODE
            </div>

            {/* Coupon Code Dashed Box */}
            <div className="mt-2 p-2 sm:p-3 border-2 border-dashed border-slate-400/60 rounded-xl bg-white/5 text-center">
              <span className="font-mono font-black text-sm sm:text-lg tracking-wider text-white select-all">
                {couponCode}
              </span>
            </div>
          </div>

          {/* Referred By / Winner Info */}
          <div className="my-2 space-y-0.5">
            <div className="text-[9px] sm:text-[10px] font-mono tracking-wider text-slate-300 uppercase">
              សម្រប់សិស្សឈ្មោះ
            </div>
            <div className="font-bold text-xs sm:text-sm text-white truncate mt-[7px] pt-[4px]" title={winner['Student Name']}>
              {winner['Student Name']}
            </div>
            {winner.Phone && (
              <div className="text-[10px] font-mono text-slate-300">
                {winner.Phone}
              </div>
            )}
          </div>

          {/* Valid Until */}
          <div className="pt-2 border-t border-slate-700/80 flex items-center justify-between">
            <div>
              <div className="text-[9px] sm:text-[10px] font-mono tracking-wider text-slate-300 uppercase">
                VALID UNTIL · ប្រើមុន
              </div>
              <div className="font-mono font-bold text-xs sm:text-sm text-amber-400">
                {validUntil}
              </div>
            </div>
            {isWinnerClaimed && (
              <div className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded text-[9px] font-mono font-bold uppercase">
                CLAIMED
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
