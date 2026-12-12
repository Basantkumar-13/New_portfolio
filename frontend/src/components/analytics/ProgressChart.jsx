import { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

function CustomTooltip({ active, payload, label, unitLabel }) {
  if (!active || !payload || !payload.length) return null;
  const val = payload[0]?.value ?? 0;

  return (
    <div className="rounded-xl bg-[#071F19]/95 text-white border border-emerald-400/35 px-3.5 py-2.5 shadow-xl backdrop-blur-md">
      <div className="text-[11px] font-mono text-[#8EE2B2] mb-0.5">{label}</div>
      <div className="text-sm font-bold font-mono flex items-baseline gap-1.5">
        <span>{val}</span>
        <span className="text-[11px] font-normal text-white/75">
          {unitLabel}
          {val === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  );
}

export default function ProgressChart({
  data = [],
  dataKey = 'submissions',
  xAxisKey = 'month',
  title = 'Monthly Activity Velocity',
  subtitle = 'Recorded submissions aggregated by month',
  badge = null,
  badgeText = null,
  unitLabel = 'submission',
  loading = false,
  error = null,
  emptyMessage = 'No monthly activity records available yet.',
}) {
  const { isDark } = useTheme();
  const displayBadge = badge || badgeText;

  const { peakPoint, totalCount } = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) {
      return { peakPoint: null, totalCount: 0 };
    }
    let peak = null;
    let total = 0;
    for (const item of data) {
      const val = Number(item?.[dataKey] || 0);
      total += val;
      if (!peak || val > Number(peak?.[dataKey] || 0)) {
        peak = item;
      }
    }
    return { peakPoint: peak, totalCount: total };
  }, [data, dataKey]);

  const strokeColor = isDark ? '#5EEAD4' : '#059669';
  const dotFill = isDark ? '#071F19' : '#FFFFFF';
  const axisTickColor = isDark ? '#8AA39B' : '#5D7A6F';
  const gridStroke = isDark ? 'rgba(142, 226, 178, 0.10)' : 'rgba(5, 150, 105, 0.10)';

  return (
    <div className="glass-card relative overflow-hidden p-6">
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-mint-500 to-teal-400 opacity-85" />
      <div className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-gradient-to-br from-emerald-400/20 via-teal-300/10 to-transparent blur-2xl opacity-75" />

      <div className="relative flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/15 text-emerald-700 dark:text-mint-300 border border-emerald-500/25 flex items-center justify-center shrink-0 mt-0.5">
            <TrendingUp size={17} strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary-dark">{title}</h3>
            <p className="text-xs text-text-muted-dark">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {peakPoint && Number(peakPoint[dataKey] || 0) > 0 && (
            <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-pill bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
              Peak: {peakPoint[xAxisKey]} ({peakPoint[dataKey]})
            </span>
          )}
          {displayBadge && (
            <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-pill bg-emerald-500/12 text-emerald-700 dark:text-mint-300 border border-emerald-500/25">
              {displayBadge}
            </span>
          )}
          {!loading && data?.length > 0 && (
            <span className="text-[11px] font-mono font-medium px-2.5 py-1 rounded-pill bg-black/[0.04] dark:bg-white/[0.08] text-text-secondary-dark border border-black/5 dark:border-white/10">
              {totalCount} total
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="h-64 w-full rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
      ) : error ? (
        <div className="h-64 w-full flex items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/20 px-4 text-xs text-rose-600 dark:text-rose-300 text-center">
          {error}
        </div>
      ) : !data || data.length === 0 ? (
        <div className="h-64 w-full flex items-center justify-center rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/5 dark:border-white/10 px-4 text-xs text-text-muted-dark text-center">
          {emptyMessage}
        </div>
      ) : (
        <div className="relative h-64 w-full rounded-2xl bg-[#F4F9F6]/90 dark:bg-[#041511]/70 border border-[#DCE8E1] dark:border-white/10 pt-4 pb-2 px-2 sm:px-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
              <defs>
                <linearGradient id="velocityAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isDark ? '#34D399' : '#10B981'} stopOpacity={0.42} />
                  <stop offset="65%" stopColor={isDark ? '#2DD4BF' : '#34D399'} stopOpacity={0.14} />
                  <stop offset="100%" stopColor={isDark ? '#2DD4BF' : '#34D399'} stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="velocityStrokeGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={isDark ? '#34D399' : '#059669'} />
                  <stop offset="50%" stopColor={isDark ? '#8EE2B2' : '#10B981'} />
                  <stop offset="100%" stopColor={isDark ? '#2DD4BF' : '#0D9488'} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={gridStroke} />
              <XAxis
                dataKey={xAxisKey}
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                tick={{ fontSize: 11, fill: axisTickColor, fontFamily: 'JetBrains Mono, monospace' }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                width={38}
                allowDecimals={false}
                tick={{ fontSize: 11, fill: axisTickColor, fontFamily: 'JetBrains Mono, monospace' }}
              />
              <Tooltip
                cursor={{ stroke: strokeColor, strokeWidth: 1, strokeDasharray: '4 4' }}
                content={<CustomTooltip unitLabel={unitLabel} />}
              />
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke="url(#velocityStrokeGradient)"
                strokeWidth={2.75}
                fillOpacity={1}
                fill="url(#velocityAreaGradient)"
                dot={{
                  r: 4,
                  fill: dotFill,
                  stroke: strokeColor,
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 6,
                  fill: strokeColor,
                  stroke: dotFill,
                  strokeWidth: 2.5,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
