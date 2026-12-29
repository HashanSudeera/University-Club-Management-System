import React from 'react';
import { Users, CalendarDays, Megaphone, Award } from 'lucide-react';
import ClubTierBadge from './ClubTierBadge.jsx';
import { CLUB_TIER_CONFIG, calculateClubTier } from '../utils/clubTierConfig.js';

/**
 * Displays a club's overall gamification tier, total score, progress toward the next tier,
 * and a detailed point breakdown across members, events, activities, and regular member ranks.
 */
function ClubGamificationCard({
  gamificationScore = 0,
  clubTier,
  scoreBreakdown = {},
  clubName = '',
  className = '',
}) {
  const safeScore = Math.max(0, Number(gamificationScore) || 0);
  const resolvedTier = CLUB_TIER_CONFIG[clubTier]
    ? clubTier
    : calculateClubTier(safeScore);
  const cfg = CLUB_TIER_CONFIG[resolvedTier];

  const isMaxTier = !cfg.nextMin;
  const remaining = isMaxTier ? 0 : Math.max(0, cfg.nextMin - safeScore);
  const progressPercent = isMaxTier
    ? 100
    : Math.min(100, Math.max(0, ((safeScore - cfg.min) / (cfg.nextMin - cfg.min)) * 100));

  const memberPoints = scoreBreakdown?.memberPoints ?? 0;
  const eventPoints = scoreBreakdown?.eventPoints ?? 0;
  const activityPoints = scoreBreakdown?.activityPoints ?? 0;
  const memberRankPoints = scoreBreakdown?.memberRankPoints ?? 0;

  const memberCount = scoreBreakdown?.memberCount ?? 0;
  const eventCount = scoreBreakdown?.eventCount ?? 0;
  const activityCount = scoreBreakdown?.activityCount ?? 0;
  const goldMembers = scoreBreakdown?.goldMembers ?? 0;
  const silverMembers = scoreBreakdown?.silverMembers ?? 0;
  const bronzeMembers = scoreBreakdown?.bronzeMembers ?? 0;

  const breakdownItems = [
    {
      key: 'members',
      label: 'Members',
      points: memberPoints,
      detail: `${memberCount} ${memberCount === 1 ? 'member' : 'members'} × 10 pts`,
      Icon: Users,
    },
    {
      key: 'events',
      label: 'Events Hosted',
      points: eventPoints,
      detail: `${eventCount} ${eventCount === 1 ? 'event' : 'events'} × 50 pts`,
      Icon: CalendarDays,
    },
    {
      key: 'activities',
      label: 'Activities & News',
      points: activityPoints,
      detail: `${activityCount} ${activityCount === 1 ? 'item' : 'items'} × 15 pts`,
      Icon: Megaphone,
    },
    {
      key: 'ranks',
      label: 'Member Rank Bonuses',
      points: memberRankPoints,
      detail: `${goldMembers} Gold (+50) • ${silverMembers} Silver (+20) • ${bronzeMembers} Bronze (+5)`,
      Icon: Award,
    },
  ];

  return (
    <div
      style={cfg.cardStyle}
      className={`rounded-2xl border p-5 md:p-6 text-white space-y-5 transition-all duration-300 ${className}`}
    >
      {/* Top Row: Tier Badge + Total Club Score */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p
            style={{ color: cfg.subText }}
            className="text-[11px] font-bold uppercase tracking-wider"
          >
            {clubName ? `${clubName} • Club Gamification` : 'Club Gamification Details'}
          </p>
          <div className="flex items-center gap-2.5 flex-wrap">
            <ClubTierBadge clubTier={resolvedTier} score={safeScore} />
            <span style={{ color: cfg.subText }} className="text-xs font-medium">
              {isMaxTier ? 'Top University Club Status' : `Next: ${cfg.nextTier}`}
            </span>
          </div>
        </div>

        <div className="text-right">
          <p
            style={{ color: cfg.subText }}
            className="text-[11px] font-bold uppercase tracking-wider"
          >
            Club Score
          </p>
          <p style={{ color: cfg.accentText }} className="text-3xl font-extrabold leading-tight">
            {safeScore}{' '}
            <span style={{ color: cfg.subText }} className="text-xs font-bold">
              PTS
            </span>
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
          <div
            style={{
              width: `${progressPercent}%`,
              background: cfg.progressColor,
            }}
            className="h-full rounded-full transition-all duration-500"
          />
        </div>
        <div className="flex items-center justify-between text-xs">
          <span style={{ color: cfg.subText }} className="font-medium">
            {isMaxTier
              ? 'Max Tier: Legend Club!'
              : `${remaining} pts more to reach ${cfg.nextTier}`}
          </span>
          {!isMaxTier && (
            <span style={{ color: cfg.subText }} className="font-semibold">
              {safeScore} / {cfg.nextMin} pts
            </span>
          )}
        </div>
      </div>

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        {breakdownItems.map((item) => {
          const { Icon } = item;
          return (
            <div
              key={item.key}
              className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-3 flex flex-col justify-between gap-1.5 backdrop-blur-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span style={{ color: cfg.subText }} className="text-[11px] font-semibold">
                  {item.label}
                </span>
                <Icon className="w-3.5 h-3.5 opacity-80 shrink-0" style={{ color: cfg.accentText }} />
              </div>
              <p style={{ color: cfg.accentText }} className="text-lg font-extrabold leading-none">
                +{item.points}{' '}
                <span style={{ color: cfg.subText }} className="text-[10px] font-bold">
                  pts
                </span>
              </p>
              <p style={{ color: cfg.subText }} className="text-[10px] leading-snug opacity-90">
                {item.detail}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ClubGamificationCard;
