using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Incidents.Commands.CloseIncident;

/// <summary>
/// Close a resolved incident (PRD §7, §9.1). Atomic transition to
/// <see cref="IncidentStatus.Closed"/> with an <see cref="TimelineEventType.IncidentClosed"/>
/// timeline event. Only Governance/Admin or OperationsStaff can close.
/// </summary>
public sealed record CloseIncidentCommand(
    string Reference,
    string? ClosureNote = null) : IRequest<CloseIncidentResult>;

public sealed record CloseIncidentResult(
    Guid IncidentId,
    string Reference,
    IncidentStatus Status,
    DateTime ClosedAtUtc);
