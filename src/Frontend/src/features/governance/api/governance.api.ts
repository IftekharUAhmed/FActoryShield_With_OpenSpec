import { http } from '@/services/http';
import type { NumberMap } from '@/lib/enums';

/**
 * Wire shape for `GET /api/v1/governance/counters` — mirrors
 * FactoryShield.Application.Governance.Dtos.GovernanceCounters.
 *
 * The backend serializes enum-keyed dictionaries as JSON objects with numeric
 * string keys (e.g. {"2": 14, "13": 7}). At runtime we read them with
 * `byStatus[IncidentStatus.Submitted]` etc., which always evaluates to a
 * `number | undefined`; we widen with `NumberMap` for ergonomic lookup.
 */
export interface GovernanceCounters {
  byStatus: NumberMap;
  bySeverity: NumberMap;
  bySlaStage: NumberMap;
  totalIncidents: number;
  /**
   * Pre-computed "strict open" count: Submitted + Claimed + Assigned +
   * InInvestigation. Surfaced by the Open Incidents KPI tile so the value is
   * authoritative from the server.
   */
  openIncidents: number;
  /** Pre-computed closure rate (0..1) — Resolved+Closed / Total. 0 when total is 0. */
  closureRate?: number;
  generatedAtUtc: string;
}

/**
 * Wire shape for `GET /api/v1/reports/incident-trend` — trend vs closures
 * dataset (PRD §13).
 */
export interface IncidentTrendReport {
  fromUtc: string;
  toUtc: string;
  factoryId: string | null;
  includesConfidentialData: boolean;
  totalIncidents: number;
  confidentialIncidents: number;
  points: IncidentTrendPointWire[];
}
export interface IncidentTrendPointWire {
  dateBucket: string;
  totalIncidents: number;
  confidentialIncidents: number;
}

/**
 * Wire shape for `GET /api/v1/incidents/dashboard-summary` — mirrors
 * FactoryShield.Application.Incidents.Queries.GetDashboardSummary.DashboardSummary.
 */
export interface DashboardSummary {
  factoryId: string | null;
  totalIncidents: number;
  openIncidents: number;
  resolvedIncidents: number;
  rejectedIncidents: number;
  breachedSlaCount: number;
  byStatus: NumberMap;
  bySeverity: NumberMap;
  bySlaStage: NumberMap;
  trend: DashboardTrendPoint[];
  generatedAtUtc: string;
}

export interface DashboardTrendPoint {
  dateBucket: string;
  submitted: number;
  resolved: number;
}

export const governanceApi = {
  async counters(): Promise<GovernanceCounters> {
    const res = await http.get<GovernanceCounters>('/governance/counters');
    return res.data;
  },
  async dashboardSummary(opts?: { factoryId?: string; trendDays?: number }): Promise<DashboardSummary> {
    const res = await http.get<DashboardSummary>('/incidents/dashboard-summary', {
      params: {
        factoryId: opts?.factoryId,
        trendDays: opts?.trendDays ?? 30,
      },
    });
    return res.data;
  },
  async incidentTrend(opts: {
    fromUtc: string;
    toUtc: string;
    factoryId?: string;
    includeConfidential?: boolean;
  }): Promise<IncidentTrendReport> {
    const res = await http.get<IncidentTrendReport>('/reports/incident-trend', {
      params: {
        fromUtc: opts.fromUtc,
        toUtc: opts.toUtc,
        factoryId: opts.factoryId,
        includeConfidential: opts.includeConfidential ?? false,
      },
      responseType: 'json',
    });
    return res.data;
  },
  async exportReport(opts: {
    reportKey: string;
    format: 'pdf' | 'csv' | 'json';
    fromUtc: string;
    toUtc: string;
    factoryId?: string;
    includeConfidential?: boolean;
  }): Promise<{ blob: Blob; exportId: string | null; contentType: string; fileName: string }> {
    const res = await http.get('/reports/export', {
      params: {
        reportKey: opts.reportKey,
        format: opts.format,
        fromUtc: opts.fromUtc,
        toUtc: opts.toUtc,
        factoryId: opts.factoryId,
        includeConfidential: opts.includeConfidential ?? false,
      },
      responseType: 'blob',
    });
    const exportId = (res.headers['x-report-export-id'] as string | undefined) ?? null;
    const contentType =
      (res.headers['content-type'] as string | undefined) ??
      (opts.format === 'csv' ? 'text/csv' : 'application/octet-stream');

    // Determine a sensible filename — the server returns it via Content-Disposition
    // but many browsers strip it; we fall back to a synthesized name derived from
    // the reportKey + format.
    const disposition = (res.headers['content-disposition'] as string | undefined) ?? '';
    const fileNameMatch = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
    const fileName = fileNameMatch?.[1] ?? `${opts.reportKey}-${Date.now()}.${opts.format}`;
    return { blob: res.data as Blob, exportId, contentType, fileName };
  },
};