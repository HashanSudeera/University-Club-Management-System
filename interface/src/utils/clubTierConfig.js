import { Shield, Award, Crown, Sparkles } from 'lucide-react';

export const CLUB_TIER_CONFIG = {
  'Bronze Club': {
    name: 'Bronze Club',
    color: '#CD7F32',
    min: 0,
    nextMin: 300,
    nextTier: 'Silver Club',
    Icon: Shield,
    badgeStyle: {
      background: 'rgba(205, 127, 50, 0.16)',
      borderColor: 'rgba(205, 127, 50, 0.55)',
      color: '#9A5416',
    },
    cardStyle: {
      background: 'linear-gradient(135deg, #2b180b 0%, #4d2c14 55%, #221207 100%)',
      borderColor: 'rgba(205, 127, 50, 0.65)',
      boxShadow: '0 8px 24px rgba(205, 127, 50, 0.18)',
    },
    accentText: '#F4B97A',
    subText: 'rgba(253, 230, 208, 0.85)',
    progressColor: '#CD7F32',
    ribbonGradient:
      'linear-gradient(90deg, #6b3410 0%, #a95c23 28%, #e8a878 52%, #b8682c 76%, #6b3410 100%)',
  },
  'Silver Club': {
    name: 'Silver Club',
    color: '#94A3B8',
    min: 300,
    nextMin: 800,
    nextTier: 'Gold Club',
    Icon: Award,
    badgeStyle: {
      background: 'rgba(148, 163, 184, 0.2)',
      borderColor: 'rgba(148, 163, 184, 0.65)',
      color: '#334155',
    },
    cardStyle: {
      background: 'linear-gradient(135deg, #1e293b 0%, #475569 52%, #334155 100%)',
      borderColor: '#94A3B8',
      boxShadow: '0 8px 24px rgba(148, 163, 184, 0.3)',
    },
    accentText: '#F8FAFC',
    subText: 'rgba(226, 232, 240, 0.88)',
    progressColor: '#CBD5E1',
    ribbonGradient:
      'linear-gradient(90deg, #475569 0%, #94a3b8 28%, #f8fafc 52%, #94a3b8 76%, #475569 100%)',
  },
  'Gold Club': {
    name: 'Gold Club',
    color: '#EAB308',
    min: 800,
    nextMin: 1500,
    nextTier: 'Legend Club',
    Icon: Crown,
    badgeStyle: {
      background: 'rgba(234, 179, 8, 0.18)',
      borderColor: 'rgba(234, 179, 8, 0.65)',
      color: '#854D0E',
    },
    cardStyle: {
      background: 'linear-gradient(135deg, #422b04 0%, #855806 55%, #301f02 100%)',
      borderColor: '#EAB308',
      boxShadow: '0 8px 26px rgba(234, 179, 8, 0.28)',
    },
    accentText: '#FDE047',
    subText: 'rgba(254, 243, 199, 0.88)',
    progressColor: '#EAB308',
    ribbonGradient:
      'linear-gradient(90deg, #854d0e 0%, #ca8a04 28%, #fef08a 52%, #eab308 76%, #854d0e 100%)',
  },
  'Legend Club': {
    name: 'Legend Club',
    color: '#9333EA',
    min: 1500,
    nextMin: null,
    nextTier: null,
    Icon: Sparkles,
    badgeStyle: {
      background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.92), rgba(234, 179, 8, 0.88))',
      borderColor: 'rgba(233, 213, 255, 0.85)',
      color: '#FFFFFF',
      boxShadow: '0 0 14px rgba(147, 51, 234, 0.45)',
    },
    cardStyle: {
      background: 'linear-gradient(135deg, #2e1065 0%, #6b21a8 52%, #78350f 100%)',
      borderColor: '#C084FC',
      boxShadow: '0 10px 30px rgba(147, 51, 234, 0.35)',
    },
    accentText: '#FDE047',
    subText: 'rgba(243, 232, 255, 0.9)',
    progressColor: 'linear-gradient(90deg, #C084FC 0%, #FACC15 100%)',
    ribbonGradient:
      'linear-gradient(90deg, #6d28d9 0%, #9333ea 30%, #db2777 60%, #f59e0b 88%, #fde047 100%)',
  },
};

export const calculateClubTier = (score = 0) => {
  const safeScore = Math.max(0, Number(score) || 0);
  if (safeScore >= 1500) return 'Legend Club';
  if (safeScore >= 800) return 'Gold Club';
  if (safeScore >= 300) return 'Silver Club';
  return 'Bronze Club';
};
