using FactoryShield.Application.Resolver.Dtos;
using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Resolver.Queries.GetAssignments;

/// <summary>
/// Resolver assignment queue (PRD RES-01). Lists incidents in Assigned,
/// InInvestigation, RootCauseIdentified, or CapaOpen/CapaInProgress states
/// routed to the authenticated Resolver. Sorted by SLA stage and due date.
/// </summary>
public sealed record GetAssignmentsQuery(
    Guid ResolverId,
    int Skip,
    int Take) : IRequest<IReadOnlyList<AssignmentSummary>>;

public sealed class GetAssignmentsQueryHandler
    : IRequestHandler<GetAssignmentsQuery, IReadOnlyList<AssignmentSummary>>
{
    private static readonly IncidentStatus[] AssignmentStatuses =
    {
        IncidentStatus.Assigned,
        IncidentStatus.InInvestigation,
        IncidentStatus.RootCauseIdentified,
        IncidentStatus.CapaOpen,
        IncidentStatus.CapaInProgress
    };

    private readonly Abstractions.Persistence.IIncidentRepository _repository;

    public GetAssignmentsQueryHandler(Abstractions.Persistence.IIncidentRepository repository) =>
        _repository = repository;

    public async Task<IReadOnlyList<AssignmentSummary>> Handle(
        GetAssignmentsQuery request,
        CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 200);
        var skip = Math.Max(0, request.Skip);

        var incidents = await _repository.ListByStatusesAsync(AssignmentStatuses, skip, take, cancellationToken);

        return incidents
            .Where(i => i.ResolverId == request.ResolverId)
            .Select(i => new AssignmentSummary(
                i.Id,
                i.Reference,
                i.Category,
                i.Severity,
                i.Status,
                i.SlaStage,
                i.SlaDueAtUtc,
                i.FactoryId,
                i.DepartmentId,
                i.ResolverId ?? Guid.Empty,
                i.ApproverId,
                i.Description,
                i.ObservedAtUtc,
                i.SubmittedAtUtc))
            .ToList();
    }
}

public sealed record GetAssignmentByReferenceQuery(
    Guid ResolverId,
    string Reference) : IRequest<AssignmentDetail?>;

public sealed class GetAssignmentByReferenceQueryHandler
    : IRequestHandler<GetAssignmentByReferenceQuery, AssignmentDetail?>
{
    private readonly Abstractions.Persistence.IIncidentRepository _repository;

    public GetAssignmentByReferenceQueryHandler(Abstractions.Persistence.IIncidentRepository repository) =>
        _repository = repository;

    public async Task<AssignmentDetail?> Handle(
        GetAssignmentByReferenceQuery request,
        CancellationToken cancellationToken)
    {
        var incident = await _repository.GetByReferenceAsync(request.Reference, cancellationToken);
        if (incident is null) return null;

        var investigation = await _repository.GetInvestigationAsync(incident.Id, cancellationToken);

        var completed = incident.CorrectiveActions.Count(c => c.Status is CapaStatus.Completed or CapaStatus.Verified);

        var inv = investigation is null
            ? null
            : new InvestigationSnapshot(
                investigation.Id,
                investigation.InvestigatorId,
                investigation.StartedAtUtc,
                investigation.TargetCompletionAtUtc,
                investigation.Notes,
                investigation.Findings,
                investigation.ImmediateAction,
                investigation.LessonsLearned,
                investigation.RiskLevel,
                investigation.RootCause,
                investigation.ChecklistCompleted,
                investigation.UpdatedAtUtc);

        return new AssignmentDetail(
            incident.Id,
            incident.Reference,
            incident.Category,
            incident.Severity,
            incident.Status,
            incident.SlaStage,
            incident.SlaDueAtUtc,
            incident.FactoryId,
            incident.DepartmentId,
            incident.ResolverId ?? Guid.Empty,
            incident.ApproverId,
            incident.Description,
            incident.ObservedAtUtc,
            incident.SubmittedAtUtc,
            inv,
            incident.CorrectiveActions.Count,
            completed);
    }
}