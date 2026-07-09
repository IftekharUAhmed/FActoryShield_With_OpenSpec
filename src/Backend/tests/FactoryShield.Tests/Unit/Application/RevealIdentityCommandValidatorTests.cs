using FactoryShield.Application.Incidents.Commands.RevealIdentity;
using FluentAssertions;
using Xunit;

namespace FactoryShield.Tests.Unit.Application;

/// <summary>
/// ATDD RED-PHASE scaffold for REP-05 (see
/// _bmad-output/test-artifacts/atdd-checklist-rep-05-authorized-identity-reveal.md).
/// <see cref="RevealIdentityCommandValidator"/> currently has NO rules (stub) —
/// this test is [Skip]ped so it doesn't show as a failure in the existing green
/// suite. Remove Skip to activate the red phase, then implement the "Reason is
/// required" rule (PRD lines 500/576) until it passes.
/// </summary>
public sealed class RevealIdentityCommandValidatorTests
{
    private readonly RevealIdentityCommandValidator _validator = new();

    [Theory(Skip = "ATDD RED-PHASE scaffold — remove Skip when implementing REP-05's reason-required rule.")]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void Validate_fails_when_reason_is_empty_or_whitespace(string? reason)
    {
        var result = _validator.Validate(new RevealIdentityCommand("FS-2026-000001", reason!));

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == nameof(RevealIdentityCommand.Reason));
    }

    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when implementing REP-05's reason-required rule.")]
    public void Validate_succeeds_when_reason_is_a_non_empty_string()
    {
        var result = _validator.Validate(new RevealIdentityCommand("FS-2026-000001", "Investigating safety incident escalation."));

        result.IsValid.Should().BeTrue();
    }
}
