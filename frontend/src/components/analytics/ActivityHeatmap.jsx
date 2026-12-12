import { useMemo } from 'react';
import SectionHeader from '../common/SectionHeader';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getLevel(count) {
  if (count >= 7) return 4;
  if (count >= 4) return 3;
  if (count >= 2) return 2;
  if (count >= 1) return 1;
  return 0;
}

function buildYearlyMonthBlocks(days, monthsCount = 12) {
  const countsByDate = new Map();
  for (const item of days || []) {
    if (item?.date) {
      countsByDate.set(item.date, Number(item.count || 0));
    }
  }

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const monthBlocks = [];

  for (let offset = monthsCount - 1; offset >= 0; offset -= 1) {
    const firstOfMonth = new Date(Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth() - offset, 1));
    const year = firstOfMonth.getUTCFullYear();
    const month = firstOfMonth.getUTCMonth();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const startWeekday = firstOfMonth.getUTCDay(); // 0=Sun..6=Sat

    const weekColumns = [];
    let currentWeek = new Array(7).fill(null);
    let monthTotal = 0;

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
      const dt = new Date(Date.UTC(year, month, dayNum));
      const dow = dt.getUTCDay();
      const isoDate = dt.toISOString().slice(0, 10);
      const isFuture = dt > todayUtc;
      const count = isFuture ? 0 : countsByDate.get(isoDate) || 0;
      monthTotal += count;

      currentWeek[dow] = {
        date: isoDate,
        count,
        level: getLevel(count),
        isFuture,
      };

      if (dow === 6 || dayNum === daysInMonth) {
        weekColumns.push(currentWeek);
        currentWeek = new Array(7).fill(null);
      }
    }

    monthBlocks.push({
      key: `${year}-${String(month + 1).padStart(2, '0')}`,
      label: MONTH_LABELS[month],
      year,
      total: monthTotal,
      weeks: weekColumns,
    });
  }

  return monthBlocks;
}

const INTENSITY_CLASSES = [
  'bg-[#E4EFE9] dark:bg-[#0D2B23] border-[#D3E3DA] dark:border-white/10',
  'bg-[#A7F3D0] dark:bg-emerald-500/30 border-[#6EE7B7] dark:border-emerald-400/35',
  'bg-[#6EE7B7] dark:bg-emerald-500/55 border-[#34D399] dark:border-emerald-400/50',
  'bg-[#10B981] dark:bg-emerald-400/80 border-[#059669] dark:border-emerald-300/75',
  'bg-[#059669] dark:bg-[#8EE2B2] border-[#047857] dark:border-[#A3EFC5]',
];

export default function ActivityHeatmap({
  months = 12,
  days = [],
  badge = 'OBSERVABILITY',
  title = 'Submission Heatmap & Cadence',
  subtitle = 'Daily accepted submission intensity across the past 12 months.',
  summary = null,
  action = null,
  loading = false,
  error = null,
  unitLabel = 'submission',
  emptyMessage = 'No submission calendar data available.',
}) {
  const monthBlocks = useMemo(() => buildYearlyMonthBlocks(days, months), [days, months]);
  const hasAnyData = (days?.length || 0) > 0;
  const yearlyTotal = useMemo(
    () => monthBlocks.reduce((acc, block) => acc + block.total, 0),
    [monthBlocks]
  );

  return (
    <div className="glass-card p-6">
      <SectionHeader
        badge={badge}
        title={title}
        subtitle={subtitle}
        action={action}
        className="mb-5"
      />

      {loading ? (
        <div className="h-36 w-full rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
      ) : error ? (
        <div className="p-4 rounded-inner bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-300">
          {error}
        </div>
      ) : !hasAnyData ? (
        <div className="p-6 rounded-inner bg-black/[0.03] dark:bg-white/[0.04] border border-black/5 dark:border-white/10 text-xs text-text-muted-dark text-center">
          {emptyMessage}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#F2F7F4]/95 dark:bg-[#041511]/75 border border-[#DCE8E1] dark:border-white/10 p-3.5 sm:p-4 overflow-x-auto">
          <div className="w-max mx-auto flex items-start gap-2.5">
            {/* Weekday axis labels */}
            <div className="grid grid-rows-7 gap-[3px] pt-2.5 text-[10px] font-mono text-text-muted-dark select-none pr-0.5 shrink-0">
              <span className="h-3 leading-3" />
              <span className="h-3 leading-3">Mon</span>
              <span className="h-3 leading-3" />
              <span className="h-3 leading-3">Wed</span>
              <span className="h-3 leading-3" />
              <span className="h-3 leading-3">Fri</span>
              <span className="h-3 leading-3" />
            </div>

            {/* 12 Monthly Div Blocks for 1-Year Heatmap */}
            <div className="flex items-start gap-2">
              {monthBlocks.map((month) => (
                <div
                  key={month.key}
                  className="flex flex-col items-center gap-2 px-2 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.03] border border-[#E2ECE6] dark:border-white/[0.07] shrink-0"
                >
                  <div className="flex gap-[3px]">
                    {month.weeks.map((week, wIdx) => (
                      <div key={`${month.key}-w-${wIdx}`} className="grid grid-rows-7 gap-[3px]">
                        {week.map((cell, dIdx) => {
                          if (!cell) {
                            return <div key={`empty-${wIdx}-${dIdx}`} className="w-3 h-3" aria-hidden="true" />;
                          }
                          if (cell.isFuture) {
                            return (
                              <div
                                key={cell.date}
                                className="w-3 h-3 rounded-[3px] border border-dashed border-[#D3E3DA]/60 dark:border-white/5 opacity-40"
                                title={`${cell.date} (upcoming)`}
                              />
                            );
                          }
                          return (
                            <div
                              key={cell.date}
                              className={`w-3 h-3 rounded-[3px] border ${INTENSITY_CLASSES[cell.level]} transition-transform duration-150 hover:scale-125 hover:ring-2 hover:ring-mint-400/70`}
                              title={`${cell.date}: ${cell.count} ${unitLabel}${cell.count === 1 ? '' : 's'}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>

                  <span className="text-[11px] font-mono font-medium text-text-secondary-dark dark:text-text-muted-dark leading-none">
                    {month.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted-dark pt-4 mt-3 border-t border-black/5 dark:border-white/10">
        <span>
          {summary || `${yearlyTotal} ${unitLabel}${yearlyTotal === 1 ? '' : 's'} in the past year`}
        </span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {INTENSITY_CLASSES.map((cls, idx) => (
            <span key={idx} className={`w-3 h-3 rounded-[3px] border ${cls}`} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
