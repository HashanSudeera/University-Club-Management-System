import React from 'react';
import { Award } from 'lucide-react';

const TIER_CONFIG = {
  Bronze: {
    name: 'Bronze',
    color: '#CD7F32',
    accentText: '#F4B97A',
    cardBg: 'linear-gradient(135deg, #2b180b 0%, #4d2c14 55%, #221207 100%)',
    cardBorder: 'rgba(205, 127, 50, 0.65)',
    cardShadow: '0 8px 24px rgba(205, 127, 50, 0.18)',
    subText: 'rgba(253, 230, 208, 0.8)',
    trackBg: 'rgba(255, 255, 255, 0.14)',
    bgTint: 'rgba(205, 127, 50, 0.2)',
    borderTint: 'rgba(205, 127, 50, 0.55)',
    textDark: '#8A4F16',
    min: 0,
    nextMin: 200,
    nextTier: 'Silver',
  },
  Silver: {
    name: 'Silver',
    color: '#E2E8F0',
    accentText: '#FFFFFF',
    cardBg: 'linear-gradient(135deg, #334155 0%, #64748b 52%, #3f4e63 100%)',
    cardBorder: '#C0C0C0',
    cardShadow: '0 8px 24px rgba(148, 163, 184, 0.32)',
    subText: 'rgba(241, 245, 249, 0.85)',
    trackBg: 'rgba(255, 255, 255, 0.2)',
    bgTint: 'rgba(192, 192, 192, 0.24)',
    borderTint: 'rgba(226, 232, 240, 0.65)',
    textDark: '#475569',
    min: 200,
    nextMin: 500,
    nextTier: 'Gold',
  },
  Gold: {
    name: 'Gold',
    color: '#FFD700',
    accentText: '#FFE96B',
    cardBg: 'linear-gradient(135deg, #422b04 0%, #805408 55%, #301f02 100%)',
    cardBorder: '#FFD700',
    cardShadow: '0 8px 26px rgba(255, 215, 0, 0.25)',
    subText: 'rgba(254, 243, 199, 0.85)',
    trackBg: 'rgba(255, 255, 255, 0.16)',
    bgTint: 'rgba(255, 215, 0, 0.2)',
    borderTint: 'rgba(255, 215, 0, 0.65)',
    textDark: '#854D0E',
    min: 500,
    nextMin: null,
    nextTier: null,
  },
};

const calculateTier = (xp = 0) => {
  if (xp >= 500) return 'Gold';
  if (xp >= 200) return 'Silver';
  return 'Bronze';
};

/**
 * Compact inline tier pill for member lists and headers.
 */
export function TierBadge({ tier, xp, showXp = false }) {
  const hasNumericXp = xp !== undefined && xp !== null && !Number.isNaN(Number(xp));
  const safeXp = hasNumericXp ? Math.max(0, Number(xp)) : 0;
  const resolvedTier = hasNumericXp
    ? calculateTier(safeXp)
    : TIER_CONFIG[tier]
    ? tier
    : 'Bronze';
  const cfg = TIER_CONFIG[resolvedTier];

  return (
    <span
      title={`${resolvedTier} Tier (${safeXp} XP)`}
      style={{
        backgroundColor: cfg.bgTint,
        borderColor: cfg.borderTint,
        color: cfg.textDark,
      }}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0"
    >
      <span style={{ color: resolvedTier === 'Silver' ? '#94A3B8' : cfg.color }} aria-hidden="true">
        ★
      </span>
      <span>{resolvedTier}</span>
      {showXp && <span className="opacity-75">· {safeXp} XP</span>}
    </span>
  );
}

/**
 * Reusable card showing a member's current tier badge, XP total, progress bar, and remaining XP.
 * Card colors dynamically adapt to Bronze, Silver, and Gold tiers based on XP.
 */
function MemberTierCard({ xp = 0, tier, userName = '', className = '' }) {
  const hasNumericXp = xp !== undefined && xp !== null && !Number.isNaN(Number(xp));
  const safeXp = hasNumericXp ? Math.max(0, Number(xp)) : 0;
  const resolvedTier = hasNumericXp
    ? calculateTier(safeXp)
    : TIER_CONFIG[tier]
    ? tier
    : 'Bronze';
  const cfg = TIER_CONFIG[resolvedTier];

  const isMaxTier = !cfg.nextMin;
  const remaining = isMaxTier ? 0 : Math.max(0, cfg.nextMin - safeXp);
  const progressPercent = isMaxTier
    ? 100
    : Math.min(100, Math.max(0, ((safeXp - cfg.min) / (cfg.nextMin - cfg.min)) * 100));

  return (
    <div
      style={{
        background: cfg.cardBg,
        border: `1.5px solid ${cfg.cardBorder}`,
        boxShadow: cfg.cardShadow,
      }}
      className={`text-white rounded-2xl p-5 space-y-4 transition-all duration-300 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            style={{
              backgroundColor: cfg.bgTint,
              borderColor: cfg.borderTint,
            }}
            className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
          >
            <Award size={22} style={{ color: cfg.color }} />
          </div>
          <div>
            {userName && (
              <p
                style={{ color: cfg.subText }}
                className="text-[11px] uppercase tracking-wider font-semibold"
              >
                {userName}
              </p>
            )}
            <span
              style={{
                backgroundColor: cfg.bgTint,
                borderColor: cfg.borderTint,
                color: cfg.color,
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold mt-0.5"
            >
              <span>★</span>
              <span>{resolvedTier} Member</span>
            </span>
          </div>
        </div>

        <div className="text-right">
          <p
            style={{ color: cfg.subText }}
            className="text-[11px] uppercase tracking-wider font-semibold"
          >
            Total XP
          </p>
          <p style={{ color: cfg.accentText }} className="text-2xl font-extrabold leading-tight">
            {safeXp}{' '}
            <span style={{ color: cfg.subText }} className="text-xs font-bold">
              XP
            </span>
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div
          style={{ backgroundColor: cfg.trackBg }}
          className="w-full h-2.5 rounded-full overflow-hidden"
        >
          <div
            style={{
              width: `${progressPercent}%`,
              backgroundColor: cfg.color,
            }}
            className="h-full rounded-full transition-all duration-500"
          />
        </div>

        <div className="flex items-center justify-between text-xs">
          <span style={{ color: cfg.subText }} className="font-medium">
            {isMaxTier
              ? 'Maximum tier reached!'
              : `${remaining} XP more to reach ${cfg.nextTier}`}
          </span>
          {!isMaxTier && (
            <span style={{ color: cfg.subText }} className="font-semibold">
              {safeXp} / {cfg.nextMin} XP
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default MemberTierCard;
