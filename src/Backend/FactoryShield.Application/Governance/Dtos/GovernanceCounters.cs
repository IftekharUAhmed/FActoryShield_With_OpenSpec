using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Governance.Dtos;

/// <summary>
/// Aggregate counter payload for Governance dashboards (PRD GOV-03).
/// Each group is a complete enumeration of the canonical enum so the UI can
/// render zero-cells consistently without coalescing missing keys.
/// </summary>
public sealed record GovernanceCounters(
    IReadOnlyDictionary<IncidentStatus, int> ByStatus,
    IReadOnlyDictionary<Severity, int> BySeverity,
    IReadOnlyDictionary<SlaStage, int> BySlaStage,
    int TotalIncidents,
    /// <summary>
    /// Pre-computed "strict open" count: Submitted + Claimed + Assigned + InInvestigation.
    /// Mirrors the operations-queue definition surfaced by the Open Incidents
    /// KPI tile. Distinct from <c>DashboardSummary.OpenIncidents</c>, which is
    /// broader (includes CAPA / Reopened / PendingReporterInput). Both are
    /// useful; the operations view uses the strict aggregate to align with
    /// Approver + Resolver queue scope.
    /// </summary>
    int OpenIncidents,
    /// <summary>
    /// Pre-computed closure rate (0..1) — Resolved + Closed divided by total.
    /// Always a finite number; 0 when TotalIncidents is 0 (MathHelpers guard).
    /// </summary>
    double ClosureRate,
    DateTime GeneratedAtUtc);