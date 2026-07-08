using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Approvals.Commands.ClaimApproval;

/// <summary>
/// Claim ownership of an incident for review (PRD APR-03 — claim locking).
/// Once claimed, only the claiming approver can decide (approve/reject). A
/// different approver hitting a decision endpoint returns 409 Conflict.
/// </summary>
public sealed record ClaimApprovalCommand(string Reference) : IRequest<ClaimApprovalResult>;

public sealed record ClaimApprovalResult(
    Guid IncidentId,
    string Reference,
    IncidentStatus Status,
    Guid ApproverId,
    DateTime ClaimedAtUtc);