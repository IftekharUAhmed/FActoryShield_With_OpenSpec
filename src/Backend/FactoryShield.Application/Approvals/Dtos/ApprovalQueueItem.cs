using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Approvals.Dtos;

/// <summary>
/// Read-model DTO for the Approver Pending Queue (PRD APR-01, APR-02).
/// Includes SLA criticality, severity, and claim state so the UI can sort
/// without a second round-trip.
/// </summary>
public sealed record ApprovalQueueItem(
    Guid Id,
    string Reference,
    IncidentCategory Category,
    Severity Severity,
    IncidentStatus Status,
    SlaStage SlaStage,
    DateTime? SlaDueAtUtc,
    Guid FactoryId,
    Guid? DepartmentId,
    string Description,
    DateTime ObservedAtUtc,
    DateTime SubmittedAtUtc,
    bool IsClaimed,
    Guid? ClaimedByApproverId);