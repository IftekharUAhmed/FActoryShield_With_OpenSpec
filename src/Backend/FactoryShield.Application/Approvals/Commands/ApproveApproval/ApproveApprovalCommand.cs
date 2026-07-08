using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Approvals.Commands.ApproveApproval;

/// <summary>
/// Approve an incident and assign a Resolver (PRD APR-05). The status, the
/// assignment, the reporter-visible state, and the timeline update atomically.
/// </summary>
public sealed record ApproveApprovalCommand(
    string Reference,
    Guid ResolverId,
    string? HandoffNote) : IRequest<ApproveApprovalResult>;

public sealed record ApproveApprovalResult(
    Guid IncidentId,
    string Reference,
    IncidentStatus Status,
    Guid ApproverId,
    Guid ResolverId,
    DateTime DecidedAtUtc);