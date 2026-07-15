using FactoryShield.Domain.Enums;
using FactoryShield.Tests.TestData.Factories;
using FluentAssertions;
using Xunit;

namespace FactoryShield.Tests.Unit.Domain;

/// <summary>
/// Pure domain unit tests for the Incident aggregate — no DB, no HTTP, sub-millisecond.
/// Exercises the lifecycle invariants the entity itself is responsible for enforcing.
/// </summary>
public sealed class IncidentTests
{
    [Fact]
    public void New_incident_starts_in_Submitted_status()
    {
        var submitterId = Guid.NewGuid();

        var incident = IncidentFactory.Create(submitterId);

        incident.Status.Should().Be(IncidentStatus.Submitted);
        incident.IsOpen.Should().BeTrue();
    }

    [Fact]
    public void ClaimByApprover_sets_approver_and_transitions_to_Claimed()
    {
        var incident = IncidentFactory.Create(Guid.NewGuid());
        var approverId = Guid.NewGuid();

        incident.ClaimByApprover(approverId);

        incident.ApproverId.Should().Be(approverId);
        incident.Status.Should().Be(IncidentStatus.Claimed);
    }

    [Fact]
    public void ClaimByApprover_throws_when_already_claimed_by_a_different_approver()
    {
        var incident = IncidentFactory.Create(Guid.NewGuid());
        incident.ClaimByApprover(Guid.NewGuid());

        var act = () => incident.ClaimByApprover(Guid.NewGuid());

        act.Should().Throw<InvalidOperationException>()
            .WithMessage("*already claimed by another approver*");
    }

    [Theory]
    [InlineData(IncidentStatus.Resolved, false)]
    [InlineData(IncidentStatus.Closed, false)]
    [InlineData(IncidentStatus.Rejected, false)]
    [InlineData(IncidentStatus.InInvestigation, true)]
    [InlineData(IncidentStatus.Assigned, true)]
    public void IsOpen_reflects_terminal_vs_active_statuses(IncidentStatus status, bool expectedOpen)
    {
        var incident = IncidentFactory.Create(Guid.NewGuid());

        incident.ChangeStatus(status);

        incident.IsOpen.Should().Be(expectedOpen);
    }
}
