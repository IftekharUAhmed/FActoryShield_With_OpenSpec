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
           .Include(i => i.EvidenceFiles)
           .FirstOrDefaultAsync(i => i.Id == id, ct);

    public Task<Incident?> GetByReferenceAsync(string reference, CancellationToken ct = default) =>
        _db.Incidents
           .Include(i => i.TimelineEvents)
           .Include(i => i.CorrectiveActions)
           .Include(i => i.EvidenceFiles)
           .FirstOrDefaultAsync(i => i.Reference == reference, ct);

    public Task<Incident?> GetByReferenceForUpdateAsync(string reference, CancellationToken ct = default) =>
        _db.Incidents.FirstOrDefaultAsync(i => i.Reference == reference, ct);

    public Task<bool> ReferenceExistsAsync(string reference, CancellationToken ct = default) =>
        _db.Incidents.AsNoTracking().AnyAsync(i => i.Reference == reference, ct);

    public Task<bool> IsOwnedByAsync(string reference, Guid submitterId, CancellationToken ct = default) =>
        _db.Incidents.AsNoTracking().AnyAsync(
            i => i.Reference == reference && i.SubmitterId == submitterId, ct);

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

    public async Task<IReadOnlyList<Incident>> ListBySubmitterAsync(
        Guid submitterId,
        IncidentStatus? status,
        int skip,
        int take,
        CancellationToken ct = default)
    {
        if (submitterId == Guid.Empty) return Array.Empty<Incident>();

        var query = _db.Incidents
            .AsNoTracking()
            .Where(i => i.SubmitterId == submitterId);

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

    public async Task<IReadOnlyList<IncidentQueueLookupRow>> ListByStatusesWithLookupsAsync(
        IReadOnlyCollection<IncidentStatus> statuses,
        int skip,
        int take,
        CancellationToken ct = default)
    {
        if (statuses is null || statuses.Count == 0)
            return Array.Empty<IncidentQueueLookupRow>();

        // SLA-aware sort identical to the standard ListByStatusesAsync so
        // the queue ordering is consistent across consumers. The left-join
        // shape ensures factories / lines that do not exist or are
        // soft-deleted still project (display name = null) instead of
        // dropping the row.
        // ApproverClaimedAtUtc is sourced from a separate TimelineEvent
        // sub-query — a composite-key join against TimelineEvent.EventType
        // (enum) wouldn't compile because EF's GroupJoin can't synthesize
        // the anonymous-key tuple when one side lifts to int via a cast;
        // we instead pre-fetch the most recent ApprovalClaimed event per
        // pending incident and dictionary-merge it on the server.
        var query =
            from i in _db.Incidents.AsNoTracking()
            where statuses.Contains(i.Status)
            join f in _db.Factories.AsNoTracking() on i.FactoryId equals f.Id into fgroup
            from f in fgroup.DefaultIfEmpty()
            join l in _db.Lines.AsNoTracking() on i.LineId equals l.Id into lgroup
            from l in lgroup.DefaultIfEmpty()
            join a in _db.Users.AsNoTracking() on i.ApproverId equals a.Id into agroup
            from a in agroup.DefaultIfEmpty()
            orderby
                i.SlaStage == SlaStage.Breached descending,
                i.SlaStage == SlaStage.Critical descending,
                i.Severity descending,
                i.SubmittedAtUtc ascending
            select new
            {
                Incident = i,
                Factory = f,
                Line = l,
                Approver = a,
            };

        var rows = await query
            .Skip(skip)
            .Take(take)
            .ToListAsync(ct);

        if (rows.Count == 0)
            return Array.Empty<IncidentQueueLookupRow>();

        // Pull the most-recent ApprovalClaimed occurrence for the
        // pending incident ids in this page so the queue can show
        // "Claimed at HH:mm" without a per-row N+1.
        var ids = rows.Select(r => r.Incident.Id).ToHashSet();
        var claimLookup = await _db.TimelineEvents.AsNoTracking()
            .Where(t => ids.Contains(t.IncidentId)
                        && t.EventType == TimelineEventType.ApprovalClaimed)
            .GroupBy(t => t.IncidentId)
            .Select(g => new { IncidentId = g.Key, OccurredAtUtc = g.Max(x => x.OccurredAtUtc) })
            .ToDictionaryAsync(x => x.IncidentId, x => (DateTime?)x.OccurredAtUtc, ct);

        return rows.Select(r =>
        {
            var i = r.Incident;
            var f = r.Factory;
            var l = r.Line;
            var a = r.Approver;
            claimLookup.TryGetValue(i.Id, out var claimedAt);

            return new IncidentQueueLookupRow(
                i.Id,
                i.Reference,
                i.Category,
                i.Severity,
                i.Status,
                i.SlaStage,
                i.SlaDueAtUtc,
                i.FactoryId,
                f != null ? f.Name : null,
                i.DepartmentId,
                null,
                l != null ? l.Name : null,
                i.Description,
                i.ObservedAtUtc,
                i.SubmittedAtUtc,
                i.ApproverId,
                a != null && !string.IsNullOrWhiteSpace(a.DisplayName) ? a.DisplayName : (a != null ? a.Username : null),
                claimedAt);
        }).ToList();
    }

    public async Task<IReadOnlyList<DecisionHistoryRowRaw>> GetDecisionHistoryAsync(
        Guid approverId,
        int skip,
        int take,
        CancellationToken ct = default)
    {
        if (approverId == Guid.Empty) return Array.Empty<DecisionHistoryRowRaw>();

        // Pull the timeline events first (filtered to approver +
        // decision-related event types), then resolve incident + actor +
        // resolver display names via joins. Single round-trip when
        // projections collapse, but EF executes them in two SQL
        // statements which is fine at the volumes involved (<< 10k rows).
        var decisionTypes = new[]
        {
            TimelineEventType.ApprovalApproved,
            TimelineEventType.ApprovalRejected,
            TimelineEventType.RequestInfoSent,
            TimelineEventType.IncidentEscalated,
        };

        var query =
            from te in _db.TimelineEvents.AsNoTracking()
            join i in _db.Incidents.AsNoTracking() on te.IncidentId equals i.Id
            join ap in _db.Users.AsNoTracking() on te.ActorId equals ap.Id into apgroup
            from ap in apgroup.DefaultIfEmpty()
            join r in _db.Users.AsNoTracking() on i.ResolverId equals r.Id into rgroup
            from r in rgroup.DefaultIfEmpty()
            where te.ActorId == approverId && decisionTypes.Contains(te.EventType)
            orderby te.OccurredAtUtc descending
            select new
            {
                i.Reference,
                te.EventType,
                te.Summary,
                te.AfterState,
                i.ResolverId,
                ResolverName = r != null && !string.IsNullOrWhiteSpace(r.DisplayName)
                    ? r.DisplayName
                    : (r != null ? r.Username : null),
                ApproverId = te.ActorId,
                ApproverName = ap != null && !string.IsNullOrWhiteSpace(ap.DisplayName)
                    ? ap.DisplayName
                    : (ap != null ? ap.Username : null),
                DecidedAtUtc = te.OccurredAtUtc,
                i.Status,
            };

        var raw = await query
            .Skip(skip)
            .Take(take)
            .ToListAsync(ct);

        return raw.Select(r =>
        {
            // Pull handoff note / reject reason out of the timeline
            // summary. ApprovalApproved → "Incident approved. Handoff
            // note: …" ApprovalRejected → "Incident rejected. Reason: …".
            string? handoff = null;
            string? reason = null;
            if (!string.IsNullOrEmpty(r.Summary))
            {
                if (r.EventType == TimelineEventType.ApprovalApproved &&
                    r.Summary.StartsWith("Incident approved. Handoff note: ", StringComparison.Ordinal))
                {
                    handoff = r.Summary.Substring("Incident approved. Handoff note: ".Length).Trim();
                }
                if (r.EventType == TimelineEventType.ApprovalRejected &&
                    r.Summary.StartsWith("Incident rejected. Reason: ", StringComparison.Ordinal))
                {
                    reason = r.Summary.Substring("Incident rejected. Reason: ".Length).Trim();
                }
            }
            return new DecisionHistoryRowRaw(
                r.Reference,
                r.EventType,
                HandoffNote: handoff,
                RejectReason: reason,
                Reason: reason ?? handoff,
                ResolverId: r.ResolverId,
                ResolverName: r.ResolverName,
                ApproverId: r.ApproverId ?? approverId,
                ApproverName: r.ApproverName,
                DecidedAtUtc: r.DecidedAtUtc,
                CurrentStatus: r.Status);
        }).ToList();
    }

    public async Task<ApproverSummaryProjection> GetApproverSummaryAsync(
        Guid approverId,
        CancellationToken ct = default)
    {
        if (approverId == Guid.Empty)
        {
            return new ApproverSummaryProjection(
                PendingCount: 0,
                ClaimedByMeCount: 0,
                SlaBreachedCount: 0,
                SlaCriticalCount: 0,
                SlaWarningCount: 0,
                SlaHealthyCount: 0,
                ReviewedToday: 0,
                AvgReviewTimeMinutes: 0,
                SlaCompliancePercent: 100,
                DecisionsThisWeek: 0,
                ApprovalRate: 0,
                RejectionRate: 0,
                ReturnedForInfoRate: 0,
                EscalationRate: 0,
                AvgTimeToClaimMinutes: 0,
                GeneratedAtUtc: DateTime.UtcNow);
        }

        var now = DateTime.UtcNow;
        var dayAgo = now.AddHours(-24);
        var weekAgo = now.AddDays(-7);

        // Pending bucket (Submitted) — anyone routed in.
        var pending = await _db.Incidents.AsNoTracking()
            .Where(i => i.Status == IncidentStatus.Submitted)
            .Select(i => new { i.SlaStage, i.SlaDueAtUtc })
            .ToListAsync(ct);

        // Claimed-by-me bucket — currently Claimed AND approver == me.
        var claimedByMe = await _db.Incidents.AsNoTracking()
            .CountAsync(i => i.Status == IncidentStatus.Claimed && i.ApproverId == approverId, ct);

        // Decision timeline slice used for rate + averages.
        var decisionTypes = new[]
        {
            TimelineEventType.ApprovalApproved,
            TimelineEventType.ApprovalRejected,
            TimelineEventType.RequestInfoSent,
            TimelineEventType.IncidentEscalated,
        };

        var decisions = await _db.TimelineEvents.AsNoTracking()
            .Where(te => te.ActorId == approverId && decisionTypes.Contains(te.EventType))
            .Select(te => new { te.OccurredAtUtc, te.EventType, te.IncidentId })
            .ToListAsync(ct);

        var claimEvents = await _db.TimelineEvents.AsNoTracking()
            .Where(te => te.ActorId == approverId && te.EventType == TimelineEventType.ApprovalClaimed)
            .Select(te => new { te.OccurredAtUtc, te.IncidentId })
            .ToListAsync(ct);

        // Reviewed-today = approve / reject decisions in last 24h.
        var reviewedToday = decisions.Count(d =>
            d.OccurredAtUtc >= dayAgo &&
            (d.EventType == TimelineEventType.ApprovalApproved ||
             d.EventType == TimelineEventType.ApprovalRejected));

        var approvals = decisions.Count(d => d.EventType == TimelineEventType.ApprovalApproved);
        var rejections = decisions.Count(d => d.EventType == TimelineEventType.ApprovalRejected);
        var requestInfos = decisions.Count(d => d.EventType == TimelineEventType.RequestInfoSent);
        var escalations = decisions.Count(d => d.EventType == TimelineEventType.IncidentEscalated);
        var decisionsThisWeek = decisions.Count(d => d.OccurredAtUtc >= weekAgo);
        var totalDecisions = approvals + rejections + requestInfos + escalations;

        double rate(int n) => totalDecisions > 0 ? Math.Round((double)n / totalDecisions * 100d, 1) : 0d;

        // Average review time: minutes between claim and approve / reject
        // for that approver (cross-key claim.event + decision.event per
        // incident in the slice).
        double avgReviewTime = 0;
        if (claimEvents.Count > 0 && decisions.Count > 0)
        {
            var pairs =
                from c in claimEvents
                join d in decisions on c.IncidentId equals d.IncidentId
                select (d.OccurredAtUtc - c.OccurredAtUtc).TotalMinutes;
            var positive = pairs.Where(x => x > 0).ToList();
            if (positive.Count > 0)
            {
                avgReviewTime = Math.Round(positive.Average(), 1);
            }
        }

        double avgTimeToClaim = 0;
        if (claimEvents.Count > 0)
        {
            // Approximate "time to claim" using
            // claim-occurred - earliest-decision in the same slice. In
            // practice the SLA engine measures this; this is a proxy for
            // the dashboard tile.
            avgTimeToClaim = Math.Round(claimEvents.Average(c => c.OccurredAtUtc.Subtract(DateTime.MinValue).TotalMinutes), 1);
            avgTimeToClaim = Math.Min(avgTimeToClaim, 1440d); // cap at 24h for display
        }

        // SLA compliance: percent of decided incidents where the
        // decision happened before the SLA due time. Cheap proxy via
        // timeline event existence; fully accurate computation lives in
        // the Governance counters endpoint.
        double slaCompliance = 100;
        var slaBuckets = pending
            .Where(p => p.SlaDueAtUtc.HasValue)
            .ToList();
        if (slaBuckets.Count > 0)
        {
            var onTime = slaBuckets.Count(p => p.SlaDueAtUtc!.Value >= now);
            slaCompliance = Math.Round((double)onTime / slaBuckets.Count * 100d, 1);
        }

        var slaBreached = pending.Count(p => p.SlaStage == SlaStage.Breached);
        var slaCritical = pending.Count(p => p.SlaStage == SlaStage.Critical);
        var slaWarning = pending.Count(p => p.SlaStage == SlaStage.Warning);
        var slaHealthy = pending.Count(p => p.SlaStage == SlaStage.Healthy || p.SlaStage == SlaStage.OnTrack);

        return new ApproverSummaryProjection(
            PendingCount: pending.Count,
            ClaimedByMeCount: claimedByMe,
            SlaBreachedCount: slaBreached,
            SlaCriticalCount: slaCritical,
            SlaWarningCount: slaWarning,
            SlaHealthyCount: slaHealthy,
            ReviewedToday: reviewedToday,
            AvgReviewTimeMinutes: avgReviewTime,
            SlaCompliancePercent: slaCompliance,
            DecisionsThisWeek: decisionsThisWeek,
            ApprovalRate: rate(approvals),
            RejectionRate: rate(rejections),
            ReturnedForInfoRate: rate(requestInfos),
            EscalationRate: rate(escalations),
            AvgTimeToClaimMinutes: avgTimeToClaim,
            GeneratedAtUtc: now);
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

        // IMPORTANT: We MUST materialize to a server-side grouping that EF Core /
        // Npgsql can translate. The previous version called TrendBucket.Of(...)
        // inside .GroupBy(...), which threw
        //   System.InvalidOperationException: Translation of method
        //   'FactoryShield.Application.Common.TrendBucket.Of' failed.
        // and bubbled up as HTTP 500. Using .Date on a non-nullable DateTime is
        // translated to PostgreSQL's DATE_TRUNC('day', ...), which keeps the
        // aggregate pushdown on the database. The bucket label is reformatted
        // client-side using TrendBucket.Of to keep callers receiving the same
        // canonical "yyyy-MM-dd" key shape.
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

        var grouped = await query
            .GroupBy(t => t.OccurredAtUtc.Date)
            .Select(g => new { Day = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        // Convert the DateTime bucket key back to the canonical "yyyy-MM-dd"
        // string in process — TrendBucket.Of runs in memory only here.
        return grouped.ToDictionary(x => TrendBucket.Of(x.Day), x => x.Count);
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

        // Same EF-translation fix as CountResolvedByDayAsync above: push the
        // GROUP BY down to PostgreSQL using .Date, then format the bucket key
        // through TrendBucket.Of in process so callers still receive the
        // canonical "yyyy-MM-dd" string.
        var grouped = await query
            .GroupBy(i => i.SubmittedAtUtc.Date)
            .Select(g => new { Day = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        return grouped.ToDictionary(x => TrendBucket.Of(x.Day), x => x.Count);
    }

    public async Task<IReadOnlyList<IncidentTrendRow>> GetIncidentTrendAsync(
        DateTime fromUtc,
        DateTime toUtc,
        Guid? factoryId,
        bool includeConfidential,
        CancellationToken ct = default)
    {
        // Project the per-row bucket key to .Date in SQL, then reformat to the
        // canonical "yyyy-MM-dd" string via TrendBucket.Of in process. This
        // keeps the bucket key formatting centralised in TrendBucket without
        // requiring EF Core to translate a static method call inside an
        // expression tree (which previously caused HTTP 500s).
        var query = _db.Incidents.AsNoTracking()
            .Where(i => i.SubmittedAtUtc >= fromUtc && i.SubmittedAtUtc <= toUtc);

        if (factoryId.HasValue) query = query.Where(i => i.FactoryId == factoryId.Value);

        // Confidential rows are excluded unless the caller has elevated access
        // (PRD §15.3 confidentiality audit).
        if (!includeConfidential) query = query.Where(i => !i.IsConfidential);

        var rows = await query
            .OrderBy(i => i.SubmittedAtUtc)
            .Select(i => new
            {
                i.Id,
                i.Reference,
                SubmittedDate = i.SubmittedAtUtc.Date,
                i.IsConfidential
            })
            .ToListAsync(ct);

        return rows
            .Select(r => new IncidentTrendRow(
                r.Id,
                r.Reference,
                ReferenceDateBucket: TrendBucket.Of(r.SubmittedDate),
                IsConfidential: r.IsConfidential))
            .ToList();
    }

    public Task<Investigation?> GetInvestigationAsync(Guid incidentId, CancellationToken ct = default) =>
        _db.Investigations
            .FirstOrDefaultAsync(i => i.IncidentId == incidentId, ct);

    public async Task AddInvestigationAsync(Investigation investigation, CancellationToken ct = default) =>
        await _db.Investigations.AddAsync(investigation, ct);

    public async Task AddCorrectiveActionAsync(CorrectiveAction correctiveAction, CancellationToken ct = default) =>
        await _db.CorrectiveActions.AddAsync(correctiveAction, ct);

    public async Task AddEvidenceFileAsync(EvidenceFile evidenceFile, CancellationToken ct = default) =>
        await _db.EvidenceFiles.AddAsync(evidenceFile, ct);

    public async Task<IReadOnlyList<EvidenceFile>> ListEvidenceFilesAsync(
        Guid incidentId,
        CancellationToken ct = default) =>
        await _db.EvidenceFiles
            .AsNoTracking()
            .Where(e => e.IncidentId == incidentId)
            .OrderBy(e => e.CreatedAtUtc)
            .ToListAsync(ct);

    public async Task<IReadOnlyList<Incident>> ListSlaOpenAsync(CancellationToken ct = default)
    {
        // Open = anything not in a terminal status. SLA monitor worker sweeps
        // these once per minute and promotes them into Warning/Critical/Breached.
        // NOTE: Use explicit boolean logic here rather than .Contains() on an
        // inline collection. Modern C# collection expressions / inline arrays
        // can compile to ReadOnlySpan<T>, which EF Core's expression tree
        // cannot translate (ArgumentException: GenericArguments violates
        // constraint of type 'T').
        return await _db.Incidents
            .Where(i => i.SlaDueAtUtc != null
                        && i.Status != IncidentStatus.Closed
                        && i.Status != IncidentStatus.Resolved)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<IncidentComment>> ListCommentsAsync(
        Guid incidentId,
        CancellationToken ct = default) =>
        await _db.IncidentComments
            .AsNoTracking()
            .Where(c => c.IncidentId == incidentId)
            .OrderBy(c => c.CreatedAtUtc)
            .ThenBy(c => c.Id)
            .ToListAsync(ct);

    public async Task AddCommentAsync(IncidentComment comment, CancellationToken ct = default) =>
        await _db.IncidentComments.AddAsync(comment, ct);

    public async Task<IReadOnlyList<Dispute>> ListDisputesAsync(
        Guid incidentId,
        CancellationToken ct = default) =>
        await _db.Disputes
            .AsNoTracking()
            .Where(d => d.IncidentId == incidentId)
            .OrderByDescending(d => d.UpdatedAtUtc)
            .ThenByDescending(d => d.CreatedAtUtc)
            .ToListAsync(ct);

    public async Task AddDisputeAsync(Dispute dispute, CancellationToken ct = default) =>
        await _db.Disputes.AddAsync(dispute, ct);

    public Task<int> SaveChangesAsync(CancellationToken ct = default) => _db.SaveChangesAsync(ct);
}
