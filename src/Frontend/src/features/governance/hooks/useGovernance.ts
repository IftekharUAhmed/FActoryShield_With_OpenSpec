import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { governanceApi } from '@/features/governance/api/governance.api';

/**
 * PRD GOV-03 — live counter tiles on the Governance Dashboard.
 * Cached for 30s (matches React Query default in providers).
 */
export function useGovernanceCounters() {
  return useQuery({
    queryKey: ['governance', 'counters'],
    queryFn: () => governanceApi.counters(),
  });
}

/**
 * PRD §7 / §13 — dashboard summary feeds trend chart + closure rate tiles.
 */
export function useDashboardSummary(opts?: { factoryId?: string; trendDays?: number }) {
  return useQuery({
    queryKey: ['governance', 'dashboard-summary', opts?.factoryId ?? null, opts?.trendDays ?? 30],
    queryFn: () => governanceApi.dashboardSummary(opts),
  });
}

/**
 * PRD §13 — Incident Trend vs Closures dataset for the Line chart.
 * Defaults to the last 30 days.
 */
export function useIncidentTrend(opts: {
  fromUtc: string;
  toUtc: string;
  factoryId?: string;
  includeConfidential?: boolean;
}) {
  return useQuery({
    queryKey: [
      'governance',
      'incident-trend',
      opts.fromUtc,
      opts.toUtc,
      opts.factoryId ?? null,
      opts.includeConfidential ?? false,
    ],
    queryFn: () => governanceApi.incidentTrend(opts),
    staleTime: 30_000,
  });
}

/**
 * PRD §13 / MONITORER §4.4 — Export a governance report (PDF / CSV / JSON).
 * The mutation returns a Blob + exportId so the caller can push a toast and
 * trigger a browser download.
 */
export function useExportReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (opts: {
      reportKey: string;
      format: 'pdf' | 'csv' | 'json';
      fromUtc: string;
      toUtc: string;
      factoryId?: string;
      includeConfidential?: boolean;
    }) => governanceApi.exportReport(opts),
    onSuccess: (data, vars) => {
      // Materialize the Blob as an anchor click so the browser handles the download.
      const url = URL.createObjectURL(
        new Blob([data.blob], { type: data.contentType }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = data.fileName;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Free the object URL after a tick — Chrome holds onto it briefly
      // after the click event, so we delay the revoke to avoid aborts.
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      // Invalidate any caches that an export might invalidate on the server.
      qc.invalidateQueries({ queryKey: ['governance', 'counters'] });
      qc.invalidateQueries({ queryKey: ['governance', 'dashboard-summary'] });
      void vars;
    },
  });
}