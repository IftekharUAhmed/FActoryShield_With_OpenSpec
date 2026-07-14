import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { incidentsApi, type ReporterSummary } from '../api/incidents.api';

/**
 * Reporter-scoped dashboard KPI hook.
 *
 * Wraps `GET /api/v1/incidents/my-summary`, which returns counts derived
 * from the caller's own submissions only. The summary is cheap to compute
 * (server projects `ListIncidents` in memory) so we treat it as a live
 * query with a small refetch window.
 *
 * Returning a fully-defined `ReporterSummary` with zeroed defaults on
 * error/loading keeps consumers safe — they can render empty tiles
 * without a guard layer.
 */
export function useReporterSummary(): UseQueryResult<ReporterSummary> {
  return useQuery<ReporterSummary>({
    queryKey: ['incidents', 'my-summary'],
    queryFn: () => incidentsApi.mySummary(),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

const EMPTY_SUMMARY: ReporterSummary = {
  totalThisWeek: 0,
  awaitingReview: 0,
  resolvedThisMonth: 0,
  criticalOpen: 0,
  byStatus: {},
  generatedAtUtc: new Date(0).toISOString(),
};

/** Safe accessor — never returns undefined, never throws on hook errors. */
export function summaryOrEmpty(summary: ReporterSummary | undefined): ReporterSummary {
  return summary ?? EMPTY_SUMMARY;
}
