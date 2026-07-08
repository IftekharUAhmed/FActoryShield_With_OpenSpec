using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Resolver.Commands.SaveInvestigation;

/// <summary>
/// Save investigation notes, findings, root cause, risk level, immediate
/// actions, lessons learned, and checklist state (PRD RES-03).
/// </summary>
public sealed record SaveInvestigationCommand(
    string Reference,
    DateTime? StartedAtUtc,
    DateTime? TargetCompletionAtUtc,
    string? Notes,
    string? Findings,
    string? ImmediateAction,
    string? LessonsLearned,
    Severity? RiskLevel,
    string? RootCause,
    bool ChecklistCompleted) : IRequest<SaveInvestigationResult>;

public sealed record SaveInvestigationResult(
    Guid IncidentId,
    string Reference,
    Guid InvestigationId,
    IncidentStatus Status,
    DateTime SavedAtUtc);