import { useSyncExternalStore } from 'react';
import {
  fetchAdTalentJobs,
  fetchMyAdTalentApplications,
  fetchMyAdTalentJobs,
} from '@/services/api/adtalent.service';
import type { AdTalentJob } from './adTalentData';

/** AdTalent jobs synced with backend: all active jobs, user's saved, applied, and posted jobs. */
interface State {
  jobs: readonly AdTalentJob[];
  locations: readonly string[];
  saved: ReadonlySet<string>;
  applied: ReadonlySet<string>;
  posted: readonly AdTalentJob[];
  loaded: boolean;
}

let state: State = {
  jobs: [],
  locations: ['All', 'Karachi', 'Lahore', 'Islamabad', 'Remote'],
  saved: new Set(),
  applied: new Set(),
  posted: [],
  loaded: false,
};

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
const emit = () => listeners.forEach((l) => l());

export function toggleSavedJob(id: string) {
  const next = new Set(state.saved);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  state = { ...state, saved: next };
  emit();
}

export function markJobApplied(id: string) {
  if (state.applied.has(id)) return;
  const nextApplied = new Set(state.applied).add(id);
  const nextJobs = state.jobs.map((j) =>
    j.id === id ? { ...j, applicants: j.applicants + 1 } : j,
  );
  state = { ...state, applied: nextApplied, jobs: nextJobs };
  emit();
}

export function addPostedTalentJob(job: AdTalentJob) {
  const filteredJobs = state.jobs.filter((j) => j.id !== job.id);
  const filteredPosted = state.posted.filter((j) => j.id !== job.id);
  state = {
    ...state,
    jobs: [job, ...filteredJobs],
    posted: [job, ...filteredPosted],
  };
  emit();
}

export async function refreshAdTalentData(): Promise<void> {
  try {
    const res = await fetchAdTalentJobs(100);
    state = {
      ...state,
      jobs: Array.isArray(res.jobs) ? res.jobs : state.jobs,
      locations:
        Array.isArray(res.locations) && res.locations.length > 0
          ? res.locations
          : state.locations,
      loaded: true,
    };
    emit();
  } catch {
    // Keep existing state if offline/unreachable
  }

  // Authenticated calls (gracefully ignored when logged out)
  try {
    const [myJobs, myApps] = await Promise.allSettled([
      fetchMyAdTalentJobs(),
      fetchMyAdTalentApplications(),
    ]);
    const nextPosted =
      myJobs.status === 'fulfilled' && Array.isArray(myJobs.value.jobs)
        ? myJobs.value.jobs
        : state.posted;
    const nextApplied =
      myApps.status === 'fulfilled' && Array.isArray(myApps.value.appliedJobIds)
        ? new Set(myApps.value.appliedJobIds)
        : state.applied;
    state = { ...state, posted: nextPosted, applied: nextApplied };
    emit();
  } catch {
    // Ignore when unauthenticated
  }
}

export function useAdTalentJobState(): State {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
