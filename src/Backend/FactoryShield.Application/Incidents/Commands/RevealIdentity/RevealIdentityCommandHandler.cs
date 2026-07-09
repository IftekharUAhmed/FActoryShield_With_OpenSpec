using MediatR;

namespace FactoryShield.Application.Incidents.Commands.RevealIdentity;

/// <summary>
/// ATDD RED-PHASE STUB (REP-05) — intentionally unimplemented. Real implementation
/// must: verify the incident exists (404 if not), load the submitter's identity,
/// write one FactoryShield.Domain.Entities.IdentityAccessAudit row (actor = caller's
/// user id via ICurrentUserService, reason, incident id, timestamp), and return the
/// identity fields. See
/// _bmad-output/test-artifacts/atdd-checklist-rep-05-authorized-identity-reveal.md.
/// </summary>
public sealed class RevealIdentityCommandHandler : IRequestHandler<RevealIdentityCommand, RevealIdentityResult>
{
    public Task<RevealIdentityResult> Handle(RevealIdentityCommand request, CancellationToken cancellationToken) =>
        throw new NotImplementedException(
            "REP-05 authorized identity reveal is not implemented yet — see atdd-checklist-rep-05-authorized-identity-reveal.md.");
}
