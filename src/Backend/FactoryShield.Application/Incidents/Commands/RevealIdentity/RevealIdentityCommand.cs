using MediatR;

namespace FactoryShield.Application.Incidents.Commands.RevealIdentity;

/// <summary>
/// ATDD RED-PHASE STUB (REP-05) — authorized reveal of protected reporter identity.
/// See _bmad-output/test-artifacts/atdd-checklist-rep-05-authorized-identity-reveal.md
/// for the full acceptance criteria this command must satisfy once implemented.
/// </summary>
public sealed record RevealIdentityCommand(string Reference, string Reason) : IRequest<RevealIdentityResult>;

public sealed record RevealIdentityResult(
    Guid SubmitterId,
    string? Username,
    string? DisplayName);
