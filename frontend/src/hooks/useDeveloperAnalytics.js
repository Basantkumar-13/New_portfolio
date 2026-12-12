import { useState, useEffect, useCallback } from 'react';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function fetchEndpoint(path) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new Error('Cannot reach backend analytics API. Ensure FastAPI is running on port 8000 (or set VITE_API_BASE_URL).');
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const fallback =
      response.status === 500 || response.status === 404
        ? `Backend API unavailable (HTTP ${response.status}). Ensure FastAPI is running or VITE_API_BASE_URL is configured.`
        : `Request failed with status ${response.status}`;
    const detail = payload?.detail || fallback;
    throw new Error(detail);
  }

  return payload;
}

export function useDeveloperAnalytics() {
  const [leetcode, setLeetcode] = useState(null);
  const [githubProfile, setGithubProfile] = useState(null);
  const [githubRepos, setGithubRepos] = useState(null);
  const [githubActivity, setGithubActivity] = useState(null);
  const [githubContributions, setGithubContributions] = useState(null);

  const [errors, setErrors] = useState({
    leetcode: null,
    githubProfile: null,
    githubRepos: null,
    githubActivity: null,
    githubContributions: null,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(null);

  const loadAll = useCallback(async (forceRefresh = false) => {
    const suffix = forceRefresh ? '?refresh=true' : '';
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    const [lcRes, ghProfRes, ghReposRes, ghActRes, ghContribRes] = await Promise.allSettled([
      fetchEndpoint(`/api/leetcode/overview${suffix}`),
      fetchEndpoint(`/api/github/profile${suffix}`),
      fetchEndpoint(`/api/github/repositories${suffix}`),
      fetchEndpoint(`/api/github/activity${suffix}`),
      fetchEndpoint(`/api/github/contributions${suffix}`),
    ]);

    const nextErrors = {
      leetcode: lcRes.status === 'rejected' ? lcRes.reason?.message : null,
      githubProfile: ghProfRes.status === 'rejected' ? ghProfRes.reason?.message : null,
      githubRepos: ghReposRes.status === 'rejected' ? ghReposRes.reason?.message : null,
      githubActivity: ghActRes.status === 'rejected' ? ghActRes.reason?.message : null,
      githubContributions: ghContribRes.status === 'rejected' ? ghContribRes.reason?.message : null,
    };
    setErrors(nextErrors);

    const timestamps = [];

    if (lcRes.status === 'fulfilled') {
      setLeetcode(lcRes.value);
      if (lcRes.value?.last_updated) timestamps.push(lcRes.value.last_updated);
    }
    if (ghProfRes.status === 'fulfilled') {
      setGithubProfile(ghProfRes.value);
      if (ghProfRes.value?.last_updated) timestamps.push(ghProfRes.value.last_updated);
    }
    if (ghReposRes.status === 'fulfilled') {
      setGithubRepos(ghReposRes.value);
      if (ghReposRes.value?.last_updated) timestamps.push(ghReposRes.value.last_updated);
    }
    if (ghActRes.status === 'fulfilled') {
      setGithubActivity(ghActRes.value);
      if (ghActRes.value?.last_updated) timestamps.push(ghActRes.value.last_updated);
    }
    if (ghContribRes.status === 'fulfilled') {
      setGithubContributions(ghContribRes.value);
      if (ghContribRes.value?.last_updated) timestamps.push(ghContribRes.value.last_updated);
    }

    if (timestamps.length > 0) {
      const latest = timestamps
        .map((ts) => new Date(ts))
        .filter((d) => !Number.isNaN(d.getTime()))
        .sort((a, b) => b.getTime() - a.getTime())[0];
      if (latest) {
        setLastRefreshedAt(latest.toISOString());
      }
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  return {
    leetcode,
    githubProfile,
    githubRepos,
    githubActivity,
    githubContributions,
    errors,
    loading,
    refreshing,
    lastRefreshedAt,
    refresh: () => loadAll(true),
  };
}
