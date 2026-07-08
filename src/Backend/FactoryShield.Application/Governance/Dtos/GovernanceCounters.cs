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
    DateTime GeneratedAtUtc);