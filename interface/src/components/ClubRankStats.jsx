import React from 'react';
import ClubTierBadge from './ClubTierBadge.jsx';
import { CLUB_TIER_CONFIG, calculateClubTier } from '../utils/clubTierConfig.js';

/**
 * Compact club tier progress bar card (mirrors MemberTierCard layout for Club Admins).
 */
export function ClubProgressBarCard({
  gamificationScore = 0,
  clubTier,
  clubName = 'My Club',
  className = '',
}) {
  const safeScore = Math.max(0, Number(gamificationScore) || 0);
  const resolvedTier = CLUB_TIER_CONFIG[clubTier]
    ? clubTier
    : calculateClubTier(safeScore);
  const cfg = CLUB_TIER_CONFIG[resolvedTier];
  const { Icon } = cfg;

  const isMaxTier = !cfg.nextMin;
  const remaining = isMaxTier ? 0 : Math.max(0, cfg.nextMin - safeScore);
  const progressPercent = isMaxTier
    ? 100
    : Math.min(100, Math.max(0, ((safeScore - cfg.min) / (cfg.nextMin - cfg.min)) * 100));

  return (
    <div
      style={cfg.cardStyle}
      className={`text-white rounded-2xl p-5 space-y-4 transition-all duration-300 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl border border-white/20 bg-white/10 flex items-center justify-center shrink-0">
            <Icon size={22} style={{ color: cfg.accentText }} />
          </div>
          <div>
            <p
              style={{ color: cfg.subText }}
              className="text-[11px] uppercase tracking-wider font-semibold"
            >
              {clubName} • My Club Progress
            </p>
            <div className="mt-1">
              <ClubTierBadge clubTier={resolvedTier} />
            </div>
          </div>
        </div>

        <div className="text-right">
          <p
            style={{ color: cfg.subText }}
            className="text-[11px] uppercase tracking-wider font-semibold"
          >
            Club Score
          </p>
          <p style={{ color: cfg.accentText }} className="text-2xl font-extrabold leading-tight">
            {safeScore}{' '}
            <span style={{ color: cfg.subText }} className="text-xs font-bold">
              PTS
            </span>
          </p>
        </div>
      </div>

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
    </div>
  );
}

/**
 * Displays global club counts across Bronze Club, Silver Club, Gold Club, and Legend Club tiers.
 */
export function GlobalClubRankStatsBar({ clubRankStats, className = '' }) {
  const legend = clubRankStats?.legend ?? 0;
  const gold = clubRankStats?.gold ?? 0;
  const silver = clubRankStats?.silver ?? 0;
  const bronze = clubRankStats?.bronze ?? 0;
  const total = clubRankStats?.total ?? legend + gold + silver + bronze;

  const items = [
    {
      key: 'Legend Club',
      label: 'Legend Clubs',
      range: '1500+ pts',
      count: legend,
      color: '#9333EA',
      textColor: '#6B21A8',
      bg: 'rgba(147, 51, 234, 0.12)',
      border: 'rgba(147, 51, 234, 0.45)',
    },
    {
      key: 'Gold Club',
      label: 'Gold Clubs',
      range: '800–1499 pts',
      count: gold,
      color: '#EAB308',
      textColor: '#854D0E',
      bg: 'rgba(234, 179, 8, 0.14)',
      border: 'rgba(234, 179, 8, 0.55)',
    },
    {
      key: 'Silver Club',
      label: 'Silver Clubs',
      range: '300–799 pts',
      count: silver,
      color: '#94A3B8',
      textColor: '#334155',
      bg: 'rgba(192, 192, 192, 0.22)',
      border: 'rgba(148, 163, 184, 0.55)',
    },
    {
      key: 'Bronze Club',
      label: 'Bronze Clubs',
      range: '0–299 pts',
      count: bronze,
      color: '#CD7F32',
      textColor: '#8A4F16',
      bg: 'rgba(205, 127, 50, 0.15)',
      border: 'rgba(205, 127, 50, 0.5)',
    },
  ];

  return (
    <div className={`space-y-2.5 ${className}`}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
          Global Club Ranks
        </p>
        <span className="text-xs font-semibold text-gray-500">
          {total} {total === 1 ? 'Club' : 'Clubs'} Ranked
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item) => {
          const { Icon } = CLUB_TIER_CONFIG[item.key];
          return (
            <div
              key={item.key}
              style={{
                backgroundColor: item.bg,
                borderColor: item.border,
              }}
              className="rounded-xl border px-4 py-3 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: item.color }} />
                  <p style={{ color: item.textColor }} className="text-xs font-bold">
                    {item.label}
                  </p>
                </div>
                <p className="text-[10px] text-gray-500 font-medium mt-0.5">{item.range}</p>
              </div>
              <span style={{ color: item.textColor }} className="text-2xl font-extrabold">
                {item.count}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
