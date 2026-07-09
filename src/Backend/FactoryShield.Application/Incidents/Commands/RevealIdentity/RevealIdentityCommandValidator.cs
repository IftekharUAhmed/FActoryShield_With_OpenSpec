using FluentValidation;

namespace FactoryShield.Application.Incidents.Commands.RevealIdentity;

/// <summary>
/// ATDD RED-PHASE STUB (REP-05) — deliberately has NO rules yet. PRD lines 500/576
/// require reason capture before identity can be revealed ("deliberately revealed
/// only with permission and reason capture"); the real rule (Reason must be
/// non-empty, plus any length/content constraints Backend decides) is intentionally
/// left unimplemented so ATDD-REP05-001/003 fail red until built.
/// See _bmad-output/test-artifacts/atdd-checklist-rep-05-authorized-identity-reveal.md.
/// </summary>
public sealed class RevealIdentityCommandValidator : AbstractValidator<RevealIdentityCommand>
{
}
