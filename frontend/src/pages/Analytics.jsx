import { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Flame,
  GitBranch,
  GitCommit,
  RefreshCw,
  Star,
  Trophy,
} from 'lucide-react';
import SectionHeader from '../components/common/SectionHeader';
import StatsCard from '../components/analytics/StatsCard';
import ProgressChart from '../components/analytics/ProgressChart';
import ActivityHeatmap from '../components/analytics/ActivityHeatmap';
import PlatformCard from '../components/analytics/PlatformCard';
import { GithubIcon } from '../components/common/Icons';
import { useDeveloperAnalytics } from '../hooks/useDeveloperAnalytics';
import { toSafeExternalUrl } from '../utils/safeUrl';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateTime(isoString) {
  if (!isoString) return 'Not synced yet';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Not synced yet';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildMonthlyLeetCodeVelocity(calendar = []) {
  if (!Array.isArray(calendar) || calendar.length === 0) return [];
  const totals = new Map();
  const orderedKeys = [];

  for (const day of calendar) {
    if (!day?.date) continue;
    const [year, monthStr] = day.date.split('-');
    const monthIdx = Number(monthStr) - 1;
    if (!year || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) continue;
    const key = `${year}-${monthStr}`;
    if (!totals.has(key)) {
      totals.set(key, {
        month: `${MONTH_NAMES[monthIdx]} ${year.slice(2)}`,
        count: 0,
      });
      orderedKeys.push(key);
    }
    totals.get(key).count += Number(day.count || 0);
  }

  return orderedKeys.slice(-6).map((key) => totals.get(key));
}

export default function Analytics() {
  const {
    leetcode,
    githubProfile,
    githubRepos,
    githubActivity,
    githubContributions,
    errors,
    loading,
    refreshing,
    lastRefreshedAt,
    refresh,
  } = useDeveloperAnalytics();

  const [heatmapSource, setHeatmapSource] = useState('leetcode');

  const leetcodeMonthlyVelocity = useMemo(
    () => buildMonthlyLeetCodeVelocity(leetcode?.calendar),
    [leetcode?.calendar]
  );

  const githubMonthlyVelocity = useMemo(() => {
    if (!githubContributions?.monthly_velocity) return [];
    return githubContributions.monthly_velocity.map((item) => ({
      month: item.month,
      count: item.commits,
    }));
  }, [githubContributions?.monthly_velocity]);

  const activeVelocityData =
    heatmapSource === 'github' && githubMonthlyVelocity.length > 0
      ? githubMonthlyVelocity
      : leetcodeMonthlyVelocity;

  const activeCalendarData =
    heatmapSource === 'github'
      ? githubContributions?.calendar || []
      : leetcode?.calendar || [];

  const contest = leetcode?.contest;
  const hasErrors = Boolean(
    errors.leetcode || errors.githubProfile || errors.githubRepos || errors.githubActivity || errors.githubContributions
  );

  const statsCards = [
    {
      id: 'leetcode-solved',
      title: 'LeetCode Solved',
      value: loading ? '—' : leetcode ? String(leetcode.total_solved) : 'Unavailable',
      change: leetcode ? `${leetcode.total_submissions} subs` : null,
      icon: Code2,
      accent: 'mint',
      subtitle: leetcode
        ? `E ${leetcode.easy} · M ${leetcode.medium} · H ${leetcode.hard}`
        : errors.leetcode || 'Waiting for LeetCode data',
    },
    {
      id: 'leetcode-streak',
      title: 'Current Streak',
      value: loading ? '—' : leetcode ? `${leetcode.streak}d` : 'Unavailable',
      change: leetcode ? `${leetcode.total_active_days} active days` : null,
      icon: Flame,
      accent: 'orange',
      subtitle: leetcode ? 'Verified LeetCode calendar' : 'Calendar unavailable',
    },
    {
      id: 'leetcode-contest',
      title: 'Contest Rating',
      value: loading
        ? '—'
        : contest
        ? contest.has_contest_data && contest.rating != null
          ? String(Math.round(contest.rating))
          : 'Unrated'
        : 'Unavailable',
      change:
        contest?.has_contest_data && contest.top_percentage != null
          ? `Top ${contest.top_percentage}%`
          : null,
      icon: Trophy,
      accent: 'amber',
      subtitle: contest
        ? contest.has_contest_data && contest.global_ranking != null
          ? `Global Rank #${contest.global_ranking.toLocaleString()}`
          : leetcode?.ranking != null
          ? `Profile Rank #${leetcode.ranking.toLocaleString()} · 0 contests`
          : 'No rated contests attended'
        : 'Contest data unavailable',
    },
    {
      id: 'github-overview',
      title: 'GitHub Contributions',
      value: loading
        ? '—'
        : githubContributions?.available && githubContributions.total_contributions != null
        ? String(githubContributions.total_contributions)
        : githubProfile
        ? String(githubProfile.public_repos)
        : 'Unavailable',
      change: githubRepos
        ? `${githubRepos.total_stars} ${githubRepos.total_stars === 1 ? 'star' : 'stars'}`
        : null,
      icon: GitCommit,
      accent: 'teal',
      subtitle: githubProfile
        ? `${githubProfile.public_repos} public repos · ${githubProfile.followers} followers`
        : errors.githubProfile || 'GitHub profile unavailable',
    },
  ];

  const githubPlatformStats = [
    {
      label: 'Public Repos',
      value: githubProfile ? String(githubProfile.public_repos) : '—',
    },
    {
      label: 'Total Stars',
      value: githubRepos ? String(githubRepos.total_stars) : '—',
    },
  ];

  const leetcodePlatformStats = [
    {
      label: 'Solved',
      value: leetcode ? String(leetcode.total_solved) : '—',
    },
    {
      label: 'Profile Rank',
      value: leetcode?.ranking != null ? `#${leetcode.ranking.toLocaleString()}` : '—',
    },
  ];

  return (
    <div className="space-y-8 pb-8">
      <SectionHeader
        badge="ENGINEERING METRICS"
        title="Developer Analytics"
        subtitle="Live public telemetry from GitHub and LeetCode, cached on the backend for reliability."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-mono text-text-muted-dark">
              {loading
                ? 'Syncing...'
                : lastRefreshedAt
                ? `Last updated: ${formatDateTime(lastRefreshedAt)}`
                : 'No refresh recorded'}
            </span>
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing || loading}
              className="pill-badge cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
              <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
            </button>
          </div>
        }
      />

      {hasErrors && !loading && (
        <div className="glass-card p-4 border border-amber-500/30 flex items-start gap-3 text-xs text-text-secondary-dark">
          <AlertCircle size={16} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-text-primary-dark">Some external analytics feeds returned an error:</p>
            <ul className="list-disc pl-4 space-y-0.5 text-text-muted-dark">
              {errors.leetcode && <li>LeetCode: {errors.leetcode}</li>}
              {errors.githubProfile && <li>GitHub Profile: {errors.githubProfile}</li>}
              {errors.githubRepos && <li>GitHub Repositories: {errors.githubRepos}</li>}
              {errors.githubActivity && <li>GitHub Activity: {errors.githubActivity}</li>}
              {errors.githubContributions && <li>GitHub Contributions: {errors.githubContributions}</li>}
            </ul>
          </div>
        </div>
      )}

      {/* Primary KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statsCards.map((stat) => (
          <StatsCard
            key={stat.id}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            icon={stat.icon}
            accent={stat.accent}
            subtitle={stat.subtitle}
            loading={loading}
          />
        ))}
      </div>

      {/* Velocity Area Chart */}
      <ProgressChart
        data={activeVelocityData}
        dataKey="count"
        loading={loading}
        unitLabel={heatmapSource === 'github' ? 'contribution' : 'submission'}
        title={
          heatmapSource === 'github'
            ? 'GitHub Contribution Velocity'
            : 'LeetCode Monthly Submissions'
        }
        subtitle={
          heatmapSource === 'github'
            ? 'Monthly public contribution activity over recent months'
            : 'Monthly submission volume normalized from LeetCode calendar'
        }
        badge={
          heatmapSource === 'github' && githubContributions?.total_contributions != null
            ? `${githubContributions.total_contributions} contributions (1y)`
            : leetcode
            ? `${leetcode.total_active_days} active days`
            : ''
        }
        emptyMessage="No monthly activity points available for this source."
      />

      {/* Submission / Contribution Heatmap */}
      <ActivityHeatmap
        months={12}
        days={activeCalendarData}
        loading={loading}
        unitLabel={heatmapSource === 'github' ? 'contribution' : 'submission'}
        badge={heatmapSource === 'github' ? 'GITHUB CALENDAR' : 'LEETCODE HEATMAP'}
        title={
          heatmapSource === 'github'
            ? 'GitHub Contribution Cadence'
            : 'LeetCode Submission Heatmap'
        }
        subtitle={
          heatmapSource === 'github'
            ? `1-year public contribution grid for @${githubProfile?.username || githubContributions?.username || 'BasantKumar-13'}`
            : `1-year daily submission distribution for @${leetcode?.username || 'basant_yadvv'}`
        }
        summary={
          heatmapSource === 'github'
            ? githubContributions?.total_contributions != null
              ? `${githubContributions.total_contributions} contributions in the last year`
              : 'Past 12 months'
            : leetcode
            ? `${leetcode.streak}d current streak · ${leetcode.total_active_days} active days in the past year`
            : 'Past 12 months'
        }
        action={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHeatmapSource('leetcode')}
              className={`pill-badge cursor-pointer ${heatmapSource === 'leetcode' ? 'active' : ''}`}
            >
              LeetCode
            </button>
            <button
              type="button"
              onClick={() => setHeatmapSource('github')}
              className={`pill-badge cursor-pointer ${heatmapSource === 'github' ? 'active' : ''}`}
            >
              GitHub
            </button>
          </div>
        }
        emptyMessage={
          heatmapSource === 'github'
            ? errors.githubContributions || 'GitHub contribution calendar unavailable.'
            : errors.leetcode || 'LeetCode submission calendar unavailable.'
        }
      />

      {/* Platform Footprint */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-text-primary-dark">Platform Footprint</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <PlatformCard
            platform="GitHub"
            handle={`@${githubProfile?.username || 'BasantKumar-13'}`}
            link={githubProfile?.html_url || 'https://github.com/BasantKumar-13'}
            icon={GithubIcon}
            accent="emerald"
            stats={githubPlatformStats}
            loading={loading}
            error={!githubProfile ? errors.githubProfile : null}
          />
          <PlatformCard
            platform="LeetCode"
            handle={`@${leetcode?.username || 'basant_yadvv'}`}
            link={leetcode?.profile_url || 'https://leetcode.com/u/basant_yadvv/'}
            icon={Code2}
            accent="amber"
            stats={leetcodePlatformStats}
            loading={loading}
            error={!leetcode ? errors.leetcode : null}
          />
        </div>
      </div>

      {/* Detailed LeetCode Breakdown & Recent Accepted Problems */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-text-primary-dark">LeetCode Breakdown</h3>
            <p className="text-xs text-text-muted-dark">
              Accepted problems by difficulty &amp; contest standing
            </p>
          </div>

          {loading ? (
            <p className="text-xs font-mono text-text-muted-dark">Loading difficulty stats...</p>
          ) : !leetcode ? (
            <p className="text-xs font-mono text-text-muted-dark">
              {errors.leetcode || 'LeetCode data unavailable.'}
            </p>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2.5">
                {[
                  { label: 'Easy', count: leetcode.easy, accent: 'bg-mint-400' },
                  { label: 'Medium', count: leetcode.medium, accent: 'bg-amber-400' },
                  { label: 'Hard', count: leetcode.hard, accent: 'bg-rose-400' },
                ].map((tier) => {
                  const pct =
                    leetcode.total_solved > 0
                      ? Math.round((tier.count / leetcode.total_solved) * 100)
                      : 0;
                  return (
                    <div key={tier.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-text-secondary-dark font-medium">{tier.label}</span>
                        <span className="font-mono font-semibold text-text-primary-dark">
                          {tier.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${tier.accent}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-black/5 dark:border-white/10 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-text-muted-dark">Profile Ranking</span>
                  <span className="font-mono font-semibold text-text-primary-dark">
                    {leetcode.ranking != null ? `#${leetcode.ranking.toLocaleString()}` : 'Unavailable'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted-dark">Contest Rating</span>
                  <span className="font-mono font-semibold text-text-primary-dark">
                    {contest?.has_contest_data && contest.rating != null
                      ? Math.round(contest.rating)
                      : 'No rated contests'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted-dark">Contest Global Rank</span>
                  <span className="font-mono font-semibold text-text-primary-dark">
                    {contest?.has_contest_data && contest.global_ranking != null
                      ? `#${contest.global_ranking.toLocaleString()}`
                      : 'Unranked'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted-dark">Contests Attended</span>
                  <span className="font-mono font-semibold text-text-primary-dark">
                    {contest?.attended_contests_count ?? 0}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 glass-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-text-primary-dark">Recent Accepted Submissions</h3>
              <p className="text-xs text-text-muted-dark">Latest accepted LeetCode solutions</p>
            </div>
            {toSafeExternalUrl(leetcode?.profile_url) && (
              <a
                href={toSafeExternalUrl(leetcode.profile_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-mint-600 dark:text-mint-400 inline-flex items-center gap-1 hover:underline"
              >
                <span>View Profile</span>
                <ArrowUpRight size={13} />
              </a>
            )}
          </div>

          {loading ? (
            <p className="text-xs font-mono text-text-muted-dark">Loading recent submissions...</p>
          ) : !leetcode?.recent_submissions?.length ? (
            <div className="p-4 rounded-inner border border-dashed border-black/10 dark:border-white/10 text-xs font-mono text-text-muted-dark">
              {errors.leetcode || 'No recent accepted submissions available.'}
            </div>
          ) : (
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {leetcode.recent_submissions.map((item) => {
                const safeItemUrl = toSafeExternalUrl(item.url);
                return (
                  <li
                    key={`${item.title_slug}-${item.timestamp}`}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    {safeItemUrl ? (
                      <a
                        href={safeItemUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 font-medium text-text-primary-dark hover:text-mint-600 dark:hover:text-mint-400 transition-colors min-w-0"
                      >
                        <CheckCircle2 size={14} className="text-mint-500 shrink-0" />
                        <span className="truncate">{item.title}</span>
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-2 font-medium text-text-primary-dark min-w-0">
                        <CheckCircle2 size={14} className="text-mint-500 shrink-0" />
                        <span className="truncate">{item.title}</span>
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-text-muted-dark shrink-0">
                      {formatDateTime(item.submitted_at)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* GitHub Repositories, Languages & Recent Public Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-text-primary-dark">Public Repositories &amp; Languages</h3>
              <p className="text-xs text-text-muted-dark">
                {githubRepos
                  ? `${githubRepos.total_repositories} repos · ${githubRepos.total_stars} total stars`
                  : 'Verified GitHub repositories'}
              </p>
            </div>
            {toSafeExternalUrl(githubProfile?.html_url) && (
              <a
                href={toSafeExternalUrl(githubProfile.html_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-mint-600 dark:text-mint-400 inline-flex items-center gap-1 hover:underline"
              >
                <span>GitHub</span>
                <ArrowUpRight size={13} />
              </a>
            )}
          </div>

          {githubRepos?.languages?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {githubRepos.languages.map((lang) => (
                <span
                  key={lang.language}
                  className="text-[11px] font-mono px-2.5 py-1 rounded-pill bg-mint-100 dark:bg-white/10 text-mint-600 dark:text-mint-400 border border-mint-200/50 dark:border-white/10"
                >
                  {lang.language} ({lang.repos_count})
                </span>
              ))}
            </div>
          )}

          {loading ? (
            <p className="text-xs font-mono text-text-muted-dark">Loading repositories...</p>
          ) : !githubRepos?.repositories?.length ? (
            <div className="p-4 rounded-inner border border-dashed border-black/10 dark:border-white/10 text-xs font-mono text-text-muted-dark">
              {errors.githubRepos || 'No public repositories found.'}
            </div>
          ) : (
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {githubRepos.repositories.slice(0, 6).map((repo) => {
                const safeRepoUrl = toSafeExternalUrl(repo.html_url);
                return (
                  <li key={repo.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      {safeRepoUrl ? (
                        <a
                          href={safeRepoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-text-primary-dark hover:text-mint-600 dark:hover:text-mint-400 inline-flex items-center gap-1"
                        >
                          <span className="truncate">{repo.name}</span>
                          <ArrowUpRight size={12} />
                        </a>
                      ) : (
                        <span className="font-semibold text-text-primary-dark truncate block">{repo.name}</span>
                      )}
                      {repo.description && (
                        <p className="text-[11px] text-text-muted-dark truncate">{repo.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono text-[11px] text-text-muted-dark">
                      {repo.language && <span>{repo.language}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Star size={12} className="text-amber-400" />
                        {repo.stargazers_count}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-text-primary-dark">Recent Public GitHub Activity</h3>
              <p className="text-xs text-text-muted-dark">
                {githubContributions?.note || 'Latest public repository events'}
              </p>
            </div>
            <Activity size={16} className="text-mint-600 dark:text-mint-400 shrink-0" />
          </div>

          {loading ? (
            <p className="text-xs font-mono text-text-muted-dark">Loading public events...</p>
          ) : !githubActivity?.events?.length ? (
            <div className="p-4 rounded-inner border border-dashed border-black/10 dark:border-white/10 text-xs font-mono text-text-muted-dark">
              {errors.githubActivity || 'No recent public GitHub events available.'}
            </div>
          ) : (
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {githubActivity.events.slice(0, 6).map((evt) => {
                const safeEventUrl = toSafeExternalUrl(evt.repo_url);
                return (
                  <li key={evt.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    {safeEventUrl ? (
                      <a
                        href={safeEventUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-text-primary-dark hover:text-mint-600 dark:hover:text-mint-400 transition-colors min-w-0"
                      >
                        <GitBranch size={13} className="text-mint-500 shrink-0" />
                        <span className="truncate">{evt.summary}</span>
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-text-primary-dark min-w-0">
                        <GitBranch size={13} className="text-mint-500 shrink-0" />
                        <span className="truncate">{evt.summary}</span>
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-text-muted-dark shrink-0">
                      {formatDateTime(evt.created_at)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
