using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Incidents.Disputes.CreateDispute;

/// <summary>
/// Open a stakeholder dispute against an incident's outcome (PRD §8.4
/// GOV-04). Any participant in the workflow — Reporter, Approver,
/// Resolver, Governance — may open a dispute; Governance is the only
/// role that can move it to Upheld / Rejected / Reopened.
///
/// Lifecycle:
///   Created (this command) → Opened → UnderReview → Upheld | Rejected |
///   Reopened. The status transitions are domain-driven via
///   <see cref="Domain.Entities.Dispute.MarkUnderReview"/>,
///   <see cref="Domain.Entities.Dispute.Uphold"/>,
///   <see cref="Domain.Entities.Dispute.Reject"/>.
/// </summary>
public sealed record CreateDisputeCommand(
    string Reference,
    DisputeTarget Target,
    string Reason) : IRequest<CreateDisputeResult>;

public sealed record CreateDisputeResult(
    Guid DisputeId,
    Guid IncidentId,
    string Reference,
    DisputeStatus Status,
    DateTime CreatedAtUtc);