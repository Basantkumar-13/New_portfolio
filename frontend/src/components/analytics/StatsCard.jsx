import { motion } from 'motion/react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { MOTION_SPRINGS } from '../../styles/theme';

const CARD_THEMES = {
  mint: {
    cardHover: 'hover:border-emerald-400/55 dark:hover:border-emerald-400/40',
    topBar: 'from-emerald-400 via-mint-500 to-teal-400',
    glow: 'from-emerald-400/20 via-mint-300/10 to-transparent dark:from-emerald-500/20 dark:via-teal-500/10',
    iconBox:
      'bg-gradient-to-br from-emerald-500/20 to-teal-500/15 text-emerald-700 dark:text-mint-300 border-emerald-500/30',
    changePill:
      'bg-emerald-500/12 text-emerald-700 dark:text-mint-300 border-emerald-500/25',
  },
  orange: {
    cardHover: 'hover:border-orange-400/55 dark:hover:border-orange-400/40',
    topBar: 'from-orange-400 via-amber-500 to-rose-400',
    glow: 'from-orange-400/20 via-amber-300/10 to-transparent dark:from-orange-500/20 dark:via-amber-500/10',
    iconBox:
      'bg-gradient-to-br from-orange-500/20 to-amber-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
    changePill:
      'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25',
  },
  amber: {
    cardHover: 'hover:border-amber-400/55 dark:hover:border-amber-400/40',
    topBar: 'from-amber-400 via-yellow-400 to-orange-400',
    glow: 'from-amber-400/20 via-yellow-300/10 to-transparent dark:from-amber-500/20 dark:via-yellow-500/10',
    iconBox:
      'bg-gradient-to-br from-amber-500/20 to-yellow-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    changePill:
      'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
  },
  teal: {
    cardHover: 'hover:border-teal-400/55 dark:hover:border-teal-400/40',
    topBar: 'from-teal-400 via-emerald-400 to-cyan-400',
    glow: 'from-teal-400/20 via-cyan-300/10 to-transparent dark:from-teal-500/20 dark:via-cyan-500/10',
    iconBox:
      'bg-gradient-to-br from-teal-500/20 to-cyan-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    changePill:
      'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25',
  },
};

export default function StatsCard({
  title,
  value,
  change,
  isPositive = true,
  icon: Icon,
  accent = 'mint',
  subtitle,
  loading = false,
}) {
  const theme = CARD_THEMES[accent] || CARD_THEMES.mint;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={MOTION_SPRINGS.cardHover}
      className={`glass-card p-5 relative overflow-hidden flex flex-col justify-between transition-colors duration-200 ${theme.cardHover}`}
    >
      {/* Top gradient accent bar & soft corner ambient glow */}
      <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${theme.topBar} opacity-85`} />
      <div
        className={`pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-gradient-to-br ${theme.glow} blur-xl opacity-85`}
      />

      <div className="relative flex items-center justify-between gap-2 mb-3.5">
        <span className="text-xs font-semibold text-text-secondary-dark">{title}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center border shadow-2xs shrink-0 ${theme.iconBox}`}>
            <Icon size={17} strokeWidth={2.2} />
          </div>
        )}
      </div>

      {loading ? (
        <div className="relative space-y-2 animate-pulse">
          <div className="h-7 w-20 rounded-md bg-black/10 dark:bg-white/10" />
          <div className="h-3.5 w-28 rounded-md bg-black/5 dark:bg-white/5" />
        </div>
      ) : (
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-2xl font-extrabold tracking-tight text-text-primary-dark font-mono leading-none">
              {value ?? '—'}
            </span>
            {change && (
              <span
                className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-pill border text-[11px] font-semibold font-mono leading-tight ${
                  isPositive
                    ? theme.changePill
                    : 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border-rose-500/25'
                }`}
              >
                {isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {change}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[11px] font-medium text-text-secondary-dark dark:text-text-muted-dark leading-snug">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </motion.div>
  );
}
