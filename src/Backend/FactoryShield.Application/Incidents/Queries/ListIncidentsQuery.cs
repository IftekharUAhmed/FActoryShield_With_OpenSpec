using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Incidents.Queries;

/// <summary>
/// Lists incidents with role-aware scoping.
///
/// - <see cref="SubmittedByUserId"/> set: returns ONLY incidents submitted by
///   that user (PRD REP-02, REP-07). This is the safe, RBAC-correct path for
///   Reporters and powers both the HomePage "My recent reports" widget and
///   the MyReportsPage list.
/// - <see cref="FactoryId"/> / <see cref="Status"/> set: returns the
///   operations-staff view (Approver / Resolver / Governance / Administrator)
///   filtered by factory and/or status.
///
/// When both submitter and factory/status filters are present, the submitter
/// scope wins because reporter RBAC must never be widened silently.
/// </summary>
public sealed record ListIncidentsQuery(
    Guid? FactoryId,
    IncidentStatus? Status,
    int Skip,
    int Take,
    Guid? SubmittedByUserId = null) : IRequest<IReadOnlyList<Dtos.IncidentSummary>>;

public sealed record GetIncidentByReferenceQuery(string Reference)
    : IRequest<Dtos.IncidentSummary?>;
