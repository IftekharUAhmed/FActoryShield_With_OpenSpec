using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Common;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using FactoryShield.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FactoryShield.Infrastructure.Repositories;

public sealed class IncidentRepository : IIncidentRepository
{
    private readonly FactoryShieldDbContext _db;

    public IncidentRepository(FactoryShieldDbContext db) => _db = db;

    public Task<Incident?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        _db.Incidents
           .Include(i => i.TimelineEvents)
           .Include(i => i.CorrectiveActions)
           .FirstOrDefaultAsync(i => i.Id == id, ct);

    public Task<Incident?> GetByReferenceAsync(string reference, CancellationToken ct = default) =>
        _db.Incidents
           .Include(i => i.TimelineEvents)
           .Include(i => i.CorrectiveActions)
           .FirstOrDefaultAsync(i => i.Reference == reference, ct);

    public Task<Incident?> GetByReferenceForUpdateAsync(string reference, CancellationToken ct = default) =>
        _db.Incidents.FirstOrDefaultAsync(i => i.Reference == reference, ct);

    public Task<bool> ReferenceExistsAsync(string reference, CancellationToken ct = default) =>
        _db.Incidents.AsNoTracking().AnyAsync(i => i.Reference == reference, ct);

    public Task<Incident?> FindByIdempotencyKeyAsync(string idempotencyKey, CancellationToken ct = default) =>
        _db.Incidents
           .AsNoTracking()
           .FirstOrDefaultAsync(i => i.IdempotencyKey == idempotencyKey, ct);

    public async Task AddAsync(Incident incident, CancellationToken ct = default) =>
        await _db.Incidents.AddAsync(incident, ct);

    public async Task AddTimelineEventAsync(TimelineEvent timelineEvent, CancellationToken ct = default) =>
        await _db.TimelineEvents.AddAsync(timelineEvent, ct);

    public async Task<IReadOnlyList<Incident>> ListAsync(
        Guid? factoryId,
        IncidentStatus? status,
        int skip,
        int take,
        CancellationToken ct = default)
    {
        var query = _db.Incidents.AsNoTracking().AsQueryable();

        if (factoryId.HasValue) query = query.Where(i => i.FactoryId == factoryId.Value);
        if (status.HasValue) query = query.Where(i => i.Status == status.Value);

        return await query
            .OrderByDescending(i => i.SubmittedAtUtc)
            .Skip(skip)
            .Take(take)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Incident>> ListByStatusesAsync(
        IReadOnlyCollection<IncidentStatus> statuses,
        int skip,
        int take,
        CancellationToken ct = default)
    {
        if (statuses is null || statuses.Count == 0)
            return Array.Empty<Incident>();

        // SLA-aware sort: breaches first, then critical, then warning, then oldest.
        // Falls back to SubmittedAtUtc when SLA stage is null (Healthy/OnTrack).
        IQueryable<Incident> query = _db.Incidents
            .AsNoTracking()
            .Where(i => statuses.Contains(i.Status));

        return await query
            .OrderByDescending(i => i.SlaStage == SlaStage.Breached)
            .ThenByDescending(i => i.SlaStage == SlaStage.Critical)
            .ThenByDescending(i => i.Severity)
            .ThenBy(i => i.SubmittedAtUtc)
            .Skip(skip)
            .Take(take)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<TimelineEvent>> ListTimelineEventsAsync(
        Guid incidentId,
        CancellationToken ct = default) =>
        await _db.TimelineEvents
            .AsNoTracking()
            .Where(t => t.IncidentId == incidentId)
            .OrderBy(t => t.OccurredAtUtc)
            .ThenBy(t => t.Id)
            .ToListAsync(ct);

    public async Task<IReadOnlyDictionary<IncidentStatus, int>> CountByStatusAsync(
        CancellationToken ct = default) =>
        await _db.Incidents
            .AsNoTracking()
            .GroupBy(i => i.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Status, x => x.Count, ct);

    public async Task<IReadOnlyDictionary<Severity, int>> CountBySeverityAsync(
        CancellationToken ct = default) =>
        await _db.Incidents
            .AsNoTracking()
            .GroupBy(i => i.Severity)
            .Select(g => new { Severity = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Severity, x => x.Count, ct);

    public async Task<IReadOnlyDictionary<SlaStage, int>> CountBySlaStageAsync(
        CancellationToken ct = default) =>
        await _db.Incidents
            .AsNoTracking()
            .GroupBy(i => i.SlaStage)
            .Select(g => new { Stage = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Stage, x => x.Count, ct);

    public async Task<IReadOnlyDictionary<string, int>> CountResolvedByDayAsync(
        DateTime fromUtc,
        DateTime toUtc,
        Guid? factoryId,
        CancellationToken ct = default)
    {
        // Resolve / close counts come from the immutable TimelineEvent stream
        // (PRD §10.4 / GOV-02) — IncidentResolved + IncidentClosed both indicate
        // a closure that contributes to the trend.
        var resolvedEventIds = new[] { (int)TimelineEventType.IncidentResolved, (int)TimelineEventType.IncidentClosed };

        var query = _db.TimelineEvents
            .AsNoTracking()
            .Where(t => resolvedEventIds.Contains((int)t.EventType)
                        && t.OccurredAtUtc >= fromUtc
                        && t.OccurredAtUtc <= toUtc);

        // Factory filter requires joining back to the incident.
        if (factoryId.HasValue)
        {
            var factoryFiltered = from t in query
                                  join i in _db.Incidents.AsNoTracking() on t.IncidentId equals i.Id
                                  where i.FactoryId == factoryId.Value
                                  select t;
            query = factoryFiltered;
        }

        return await query
            .GroupBy(t => TrendBucket.Of(t.OccurredAtUtc))
            .Select(g => new { Day = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Day, x => x.Count, ct);
    }

    public async Task<IReadOnlyDictionary<string, int>> CountSubmittedByDayAsync(
        DateTime fromUtc,
        DateTime toUtc,
        Guid? factoryId,
        CancellationToken ct = default)
    {
        var query = _db.Incidents.AsNoTracking()
            .Where(i => i.SubmittedAtUtc >= fromUtc && i.SubmittedAtUtc <= toUtc);

        if (factoryId.HasValue) query = query.Where(i => i.FactoryId == factoryId.Value);

        return await query
            .GroupBy(i => TrendBucket.Of(i.SubmittedAtUtc))
            .Select(g => new { Day = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Day, x => x.Count, ct);
    }

    public async Task<IReadOnlyList<IncidentTrendRow>> GetIncidentTrendAsync(
        DateTime fromUtc,
        DateTime toUtc,
        Guid? factoryId,
        bool includeConfidential,
        CancellationToken ct = default)
    {
        var query = _db.Incidents.AsNoTracking()
            .Where(i => i.SubmittedAtUtc >= fromUtc && i.SubmittedAtUtc <= toUtc);

        if (factoryId.HasValue) query = query.Where(i => i.FactoryId == factoryId.Value);

        // Confidential rows are excluded unless the caller has elevated access
        // (PRD §15.3 confidentiality audit).
        if (!includeConfidential) query = query.Where(i => !i.IsConfidential);

        return await query
            .OrderBy(i => i.SubmittedAtUtc)
            .Select(i => new IncidentTrendRow(
                i.Id,
                i.Reference,
                ReferenceDateBucket: TrendBucket.Of(i.SubmittedAtUtc),
                IsConfidential: i.IsConfidential))
            .ToListAsync(ct);
    }

    public Task<Investigation?> GetInvestigationAsync(Guid incidentId, CancellationToken ct = default) =>
        _db.Investigations
            .FirstOrDefaultAsync(i => i.IncidentId == incidentId, ct);

    public async Task AddInvestigationAsync(Investigation investigation, CancellationToken ct = default) =>
        await _db.Investigations.AddAsync(investigation, ct);

    public async Task AddCorrectiveActionAsync(CorrectiveAction correctiveAction, CancellationToken ct = default) =>
        await _db.CorrectiveActions.AddAsync(correctiveAction, ct);

    public Task<int> SaveChangesAsync(CancellationToken ct = default) => _db.SaveChangesAsync(ct);
}
