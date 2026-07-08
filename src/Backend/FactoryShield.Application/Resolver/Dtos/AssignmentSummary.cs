using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Resolver.Dtos;

/// <summary>
/// Read-model DTO for Resolver Assignment Queue (PRD RES-01).
/// Includes severity, status, SLA stage, due date, location, and reporter
/// context so the Resolver UI does not need a second round-trip.
/// </summary>
public sealed record AssignmentSummary(
    Guid Id,
    string Reference,
    IncidentCategory Category,
    Severity Severity,
    IncidentStatus Status,
    SlaStage SlaStage,
    DateTime? SlaDueAtUtc,
    Guid FactoryId,
    Guid? DepartmentId,
    Guid ResolverId,
    Guid? ApproverId,
    string Description,
    DateTime ObservedAtUtc,
    DateTime SubmittedAtUtc);

/// <summary>
/// Detailed Resolver assignment DTO (PRD RES-02). Adds the latest investigation
/// snapshot and the corrective-action rollup.
/// </summary>
public sealed record AssignmentDetail(
    Guid Id,
    string Reference,
    IncidentCategory Category,
    Severity Severity,
    IncidentStatus Status,
    SlaStage SlaStage,
    DateTime? SlaDueAtUtc,
    Guid FactoryId,
    Guid? DepartmentId,
    Guid ResolverId,
    Guid? ApproverId,
    string Description,
    DateTime ObservedAtUtc,
    DateTime SubmittedAtUtc,
    InvestigationSnapshot? Investigation,
    int CorrectiveActionCount,
    int CorrectiveActionsCompleted);

public sealed record InvestigationSnapshot(
    Guid Id,
    Guid InvestigatorId,
    DateTime? StartedAtUtc,
    DateTime? TargetCompletionAtUtc,
    string? Notes,
    string? Findings,
    string? ImmediateAction,
    string? LessonsLearned,
    Severity RiskLevel,
    string? RootCause,
    bool ChecklistCompleted,
    DateTime UpdatedAtUtc);