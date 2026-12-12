/**
 * Home summary metrics defaults (verified baseline from GitHub & LeetCode).
 * MetricsRow hydrates these values live from the FastAPI backend when available.
 */

export const homeMetricsData = [
  {
    id: 'projects',
    value: '7',
    label: 'Public Repos',
    iconBg: 'bg-[#EAF6EE]',
    iconColor: 'text-[#136C49]',
    icon: 'package',
  },
  {
    id: 'problems',
    value: '123',
    label: 'Problems Solved',
    iconBg: 'bg-[#EDF3EF]',
    iconColor: 'text-[#2C4A3E]',
    icon: 'code',
  },
  {
    id: 'streak',
    value: '17',
    label: 'Day Streak',
    iconBg: 'bg-[#FFF3E8]',
    iconColor: 'text-[#F97316]',
    icon: 'flame',
  },
  {
    id: 'learning',
    value: '2+',
    label: 'Years Learning',
    iconBg: 'bg-[#EBF3FE]',
    iconColor: 'text-[#2563EB]',
    icon: 'trending',
  },
];
