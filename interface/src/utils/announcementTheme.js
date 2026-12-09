import {
  Megaphone,
  GraduationCap,
  CalendarDays,
  ClipboardCheck,
  Trophy,
  AlertTriangle,
} from 'lucide-react';

export const ANNOUNCEMENT_CATEGORY_THEMES = {
  General: {
    label: 'General',
    Icon: Megaphone,
    badgeClass: 'bg-sky-100 text-sky-700 border border-sky-200',
    iconBoxClass: 'bg-sky-100 text-sky-600 border border-sky-200',
    cardClass:
      'bg-sky-50/45 border-sky-200/80 border-l-4 border-l-sky-500 hover:border-sky-300',
  },
  Academic: {
    label: 'Academic',
    Icon: GraduationCap,
    badgeClass: 'bg-indigo-100 text-indigo-700 border border-indigo-200',
    iconBoxClass: 'bg-indigo-100 text-indigo-600 border border-indigo-200',
    cardClass:
      'bg-indigo-50/45 border-indigo-200/80 border-l-4 border-l-indigo-500 hover:border-indigo-300',
  },
  Events: {
    label: 'Events',
    Icon: CalendarDays,
    badgeClass: 'bg-purple-100 text-purple-700 border border-purple-200',
    iconBoxClass: 'bg-purple-100 text-purple-600 border border-purple-200',
    cardClass:
      'bg-purple-50/45 border-purple-200/80 border-l-4 border-l-purple-500 hover:border-purple-300',
  },
  Examinations: {
    label: 'Examinations',
    Icon: ClipboardCheck,
    badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
    iconBoxClass: 'bg-amber-100 text-amber-700 border border-amber-200',
    cardClass:
      'bg-amber-50/50 border-amber-200/80 border-l-4 border-l-amber-500 hover:border-amber-300',
  },
  Sports: {
    label: 'Sports',
    Icon: Trophy,
    badgeClass: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
    iconBoxClass: 'bg-emerald-100 text-emerald-600 border border-emerald-200',
    cardClass:
      'bg-emerald-50/45 border-emerald-200/80 border-l-4 border-l-emerald-500 hover:border-emerald-300',
  },
  Important: {
    label: 'Important',
    Icon: AlertTriangle,
    badgeClass: 'bg-red-500 text-white border border-red-600 shadow-xs',
    iconBoxClass: 'bg-red-100 text-red-600 border border-red-200',
    cardClass:
      'bg-red-50/55 border-red-200 border-l-4 border-l-red-500 hover:border-red-300',
  },
};

const NORMALIZED_LOOKUP = Object.keys(ANNOUNCEMENT_CATEGORY_THEMES).reduce((acc, key) => {
  acc[key.toLowerCase()] = ANNOUNCEMENT_CATEGORY_THEMES[key];
  return acc;
}, {});

/**
 * Resolves the Lucide icon and Tailwind color classes for an announcement category.
 */
export const getAnnouncementTheme = (category, priority) => {
  if (priority === 'URGENT' && !category) {
    return ANNOUNCEMENT_CATEGORY_THEMES.Important;
  }
  const normalized = String(category || 'General').trim().toLowerCase();
  const matched = NORMALIZED_LOOKUP[normalized];
  if (matched) return matched;

  return {
    ...ANNOUNCEMENT_CATEGORY_THEMES.General,
    label: category || 'General',
  };
};
