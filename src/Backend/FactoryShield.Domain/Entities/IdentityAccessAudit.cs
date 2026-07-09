namespace FactoryShield.Domain.Entities;

/// <summary>
/// ATDD RED-PHASE STUB (REP-05 / GOV-08) — see
/// _bmad-output/test-artifacts/atdd-checklist-rep-05-authorized-identity-reveal.md.
/// Minimal shape only, matching the PRD's identity_access_audit schema hint
/// (actor, reason, incident, timestamp). No EF configuration or migration exists
/// yet — that is real implementation work, not test scaffolding.
/// </summary>
public sealed class IdentityAccessAudit
{
    public Guid Id { get; private init; }
    public Guid IncidentId { get; private init; }
    public Guid ActorId { get; private init; }
    public string Reason { get; private init; } = default!;
    public DateTime AccessedAtUtc { get; private init; }

    private IdentityAccessAudit() { }

    public IdentityAccessAudit(Guid incidentId, Guid actorId, string reason, DateTime accessedAtUtc)
    {
        Id = Guid.NewGuid();
        IncidentId = incidentId;
        ActorId = actorId;
        Reason = reason;
        AccessedAtUtc = accessedAtUtc;
    }
}
