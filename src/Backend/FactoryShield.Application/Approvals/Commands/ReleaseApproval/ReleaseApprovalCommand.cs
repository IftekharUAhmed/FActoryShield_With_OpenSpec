using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Approvals.Commands.ReleaseApproval;

/// <summary>
/// Releases a Claimed incident back into the queue (PRD APR-03 release
/// path). Only the claiming approver can release; any other approver's
/// release attempt returns a conflict that the controller maps to 403.
/// </summary>
public sealed record ReleaseApprovalCommand(string Reference) : IRequest<ReleaseApprovalResult>;

public sealed record ReleaseApprovalResult(
    Guid IncidentId,
    string Reference,
    IncidentStatus Status,
    DateTime ReleasedAtUtc);
