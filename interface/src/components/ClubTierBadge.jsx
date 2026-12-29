import React from 'react';
import { CLUB_TIER_CONFIG, calculateClubTier } from '../utils/clubTierConfig.js';

/**
 * Clean badge showing a club's tier (Bronze Club, Silver Club, Gold Club, or Legend Club).
 */
function ClubTierBadge({
  clubTier,
  score,
  showScore = false,
  size = 'md',
  variant = 'pill',
  className = '',
}) {
  const hasScore = score !== undefined && score !== null && !Number.isNaN(Number(score));
  const safeScore = hasScore ? Math.max(0, Number(score)) : 0;
  const resolvedTier = CLUB_TIER_CONFIG[clubTier]
    ? clubTier
    : hasScore
      ? calculateClubTier(safeScore)
      : 'Bronze Club';

  const cfg = CLUB_TIER_CONFIG[resolvedTier];
  const { Icon } = cfg;
  const isLegend = resolvedTier === 'Legend Club';

  if (variant === 'ribbon') {
    return (
      <span
        title={hasScore ? `${resolvedTier} (${safeScore} pts)` : resolvedTier}
        aria-label={resolvedTier}
        style={{
          background: cfg.ribbonGradient,
          boxShadow: isLegend
            ? '0 2px 12px rgba(147, 51, 234, 0.55)'
            : '0 2px 8px rgba(0, 0, 0, 0.28)',
        }}
        className={`pointer-events-auto absolute top-[14px] -right-[26px] w-[104px] h-[16px] rotate-45 z-10 border-y border-white/25 ${className}`}
      />
    );
  }

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[10px] gap-1'
      : 'px-3 py-1 text-xs gap-1.5';

  return (
    <span
      title={hasScore ? `${resolvedTier} (${safeScore} pts)` : resolvedTier}
      style={cfg.badgeStyle}
      className={`inline-flex items-center rounded-full border font-bold shrink-0 tracking-wide ${
        !isLegend ? 'bg-white/95' : ''
      } ${sizeClasses} ${className}`}
    >
      <Icon
        className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'}
        style={{ color: isLegend ? '#FDE047' : cfg.color }}
      />
      <span>{resolvedTier}</span>
      {showScore && hasScore && <span className="opacity-80">· {safeScore} pts</span>}
    </span>
  );
}

export default ClubTierBadge;
