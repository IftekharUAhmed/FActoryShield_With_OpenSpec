using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Approvals.Dtos;

/// <summary>
/// Read-model DTO for the Approver Pending Queue (PRD APR-01, APR-02).
/// Includes SLA criticality, severity, and claim state so the UI can sort
/// without a second round-trip. Display names of the claim owner and
/// factory/department hierarchy are pre-joined so the Approver Figma
/// queue can render a single-fetch row.
///
/// Server-computed SLA elapsed percent and SLA remaining minutes are
/// also included so the UI progress bar stays purely presentational.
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
    string? FactoryName,
    Guid? DepartmentId,
    string? DepartmentName,
    string? LineName,
    string Description,
    DateTime ObservedAtUtc,
    DateTime SubmittedAtUtc,
    bool IsClaimed,
    Guid? ClaimedByApproverId,
    string? ClaimedByApproverName,
    DateTime? ClaimedAtUtc,
    int? SlaElapsedPercent,
    int? AgeMinutes,
    int? SlaRemainingMinutes);