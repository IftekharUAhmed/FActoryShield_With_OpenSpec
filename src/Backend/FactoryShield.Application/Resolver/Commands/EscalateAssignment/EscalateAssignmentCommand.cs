using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Resolver.Commands.EscalateAssignment;

/// <summary>
/// Escalate a blocked assignment (PRD RES-08). Requires a mandatory reason so
/// governance can audit the rationale. Allowed from Assigned or InInvestigation
/// states. Status is preserved — escalation is recorded as an immutable timeline
/// event plus an audit-visible flag, never as a destructive state transition.
/// </summary>
public sealed record EscalateAssignmentCommand(
    string Reference,
    string Reason) : IRequest<EscalateAssignmentResult>;

public sealed record EscalateAssignmentResult(
    Guid IncidentId,
    string Reference,
    IncidentStatus Status,
    Guid ResolverId,
    string Reason,
    DateTime EscalatedAtUtc);