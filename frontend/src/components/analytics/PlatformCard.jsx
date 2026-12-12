import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { MOTION_SPRINGS } from '../../styles/theme';
import { toSafeExternalUrl } from '../../utils/safeUrl';

const ACCENT_THEMES = {
  emerald: {
    cardHover: 'hover:border-emerald-400/55 dark:hover:border-emerald-400/40',
    topBar: 'from-emerald-400 via-mint-500 to-teal-400',
    glow: 'from-emerald-400/20 via-mint-300/10 to-transparent dark:from-emerald-500/20 dark:via-teal-500/10',
    iconBox:
      'bg-gradient-to-br from-emerald-500/20 to-teal-500/15 text-emerald-700 dark:text-mint-300 border-emerald-500/30',
    dot: 'bg-emerald-500 dark:bg-mint-400',
    linkBtn:
      'bg-emerald-500/12 hover:bg-emerald-500/22 text-emerald-700 dark:text-mint-300 border-emerald-500/25',
    statBox:
      'bg-emerald-50/80 dark:bg-emerald-950/45 border-emerald-500/18 dark:border-emerald-400/15 hover:border-emerald-500/35',
    statValue: 'text-emerald-950 dark:text-mint-100',
  },
  amber: {
    cardHover: 'hover:border-amber-400/55 dark:hover:border-amber-400/40',
    topBar: 'from-amber-400 via-orange-400 to-yellow-400',
    glow: 'from-amber-400/20 via-orange-300/10 to-transparent dark:from-amber-500/20 dark:via-orange-500/10',
    iconBox:
      'bg-gradient-to-br from-amber-500/20 to-orange-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    dot: 'bg-amber-500 dark:bg-amber-400',
    linkBtn:
      'bg-amber-500/12 hover:bg-amber-500/22 text-amber-700 dark:text-amber-300 border-amber-500/25',
    statBox:
      'bg-amber-50/80 dark:bg-amber-950/35 border-amber-500/20 dark:border-amber-400/15 hover:border-amber-500/40',
    statValue: 'text-amber-950 dark:text-amber-100',
  },
};

export default function PlatformCard({
  platform,
  handle,
  stats = [],
  link,
  icon: Icon,
  accent = 'emerald',
  loading = false,
  error = null,
}) {
  const safeLink = toSafeExternalUrl(link);
  const theme = ACCENT_THEMES[accent] || ACCENT_THEMES.emerald;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={MOTION_SPRINGS.cardHover}
      className={`glass-card relative overflow-hidden p-5 sm:p-6 flex flex-col justify-between transition-colors duration-200 ${theme.cardHover}`}
    >
      {/* Top gradient accent bar & subtle corner ambient tint */}
      <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${theme.topBar} opacity-85`} />
      <div
        className={`pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gradient-to-br ${theme.glow} blur-2xl opacity-80`}
      />

      <div className="relative flex items-center justify-between mb-4">
        <div className="flex items-center gap-3.5">
          {Icon && (
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center border shadow-sm transition-transform duration-200 ${theme.iconBox}`}
            >
              <Icon size={20} />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-text-primary-dark">{platform}</h4>
              <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
            </div>
            <p className="text-xs font-mono text-text-secondary-dark dark:text-text-muted-dark">{handle}</p>
          </div>
        </div>

        {safeLink && (
          <a
            href={safeLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${platform}`}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-pill border text-[11px] font-semibold transition-transform duration-150 active:scale-95 ${theme.linkBtn}`}
          >
            <span>Profile</span>
            <ArrowUpRight size={14} />
          </a>
        )}
      </div>

      {loading ? (
        <div className="relative grid grid-cols-2 gap-2.5 pt-3.5 border-t border-black/5 dark:border-white/10 animate-pulse">
          <div className="h-14 rounded-inner bg-black/5 dark:bg-white/5" />
          <div className="h-14 rounded-inner bg-black/5 dark:bg-white/5" />
        </div>
      ) : error ? (
        <div className="relative pt-3.5 border-t border-black/5 dark:border-white/10 text-[11px] text-rose-600 dark:text-rose-300">
          {error}
        </div>
      ) : (
        <div className="relative grid grid-cols-2 gap-3 pt-3.5 border-t border-black/[0.06] dark:border-white/10 text-center">
          {stats.map((stat, i) => (
            <div
              key={i}
              className={`p-3 rounded-inner border transition-colors duration-150 ${theme.statBox}`}
            >
              <div className={`text-base font-extrabold font-mono ${theme.statValue}`}>
                {stat.value}
              </div>
              <div className="text-[11px] font-medium text-text-secondary-dark dark:text-text-muted-dark mt-0.5">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
