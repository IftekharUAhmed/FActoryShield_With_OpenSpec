using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Approvals.Commands.RejectApproval;

/// <summary>
/// Reject an incident with a mandatory reason (PRD APR-06).
/// </summary>
public sealed record RejectApprovalCommand(
    string Reference,
    string Reason) : IRequest<RejectApprovalResult>;

public sealed record RejectApprovalResult(
    Guid IncidentId,
    string Reference,
    IncidentStatus Status,
    Guid ApproverId,
    string Reason,
    DateTime DecidedAtUtc);