using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using FactoryShield.Infrastructure.Persistence;
using FactoryShield.Tests.Fixtures;
using FactoryShield.Tests.Helpers;
using FactoryShield.Tests.TestData.Factories;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace FactoryShield.Tests.Api;

/// <summary>
/// ATDD scaffold for REP-05 (authorized identity reveal + identity_access_audit).
/// See _bmad-output/test-artifacts/atdd-checklist-rep-05-authorized-identity-reveal.md
/// for the full acceptance criteria and the story behind this file.
///
/// Split status, discovered while wiring this up (not purely hypothetical red phase):
/// - RBAC (401/405 unauthenticated, 403 wrong role) costs nothing to wire correctly
///   even on a stub endpoint, so ATDD-REP05-004/005 below PASS TODAY — deny-by-default
///   is the right default even before the feature exists, and these are kept active
///   (not skipped) as real regression coverage, not a red-phase placeholder.
/// - Everything about the actual reveal behavior (success path, reason validation,
///   the identity_access_audit write, 404 handling) is genuinely unimplemented — the
///   handler just throws NotImplementedException. Those tests are [Skip]ped so the
///   existing green suite stays green; remove Skip to activate red phase per test.
/// </summary>
public sealed class RevealIdentityAcceptanceTests : ApiTestBase
{
    public RevealIdentityAcceptanceTests(PostgresContainerFixture fixture) : base(fixture)
    {
    }

    // ATDD-REP05-004 — P0 — already passing (RBAC wired for real on the stub route)
    [Fact]
    public async Task Authenticated_but_non_authorized_caller_is_forbidden()
    {
        var (_, incident) = await SeedConfidentialIncidentAsync();
        var token = JwtTestTokenFactory.IssueToken(Guid.NewGuid(), "resolver1", [RoleName.Resolver]);
        Client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await Client.PostAsJsonAsync(
            $"/api/v1/incidents/{incident.Reference}/identity-reveal",
            new { reason = "Investigating." });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    // ATDD-REP05-005 — P1 — already passing (same shape as AuthEndpointTests' unauthenticated check)
    [Fact]
    public async Task Unauthenticated_caller_is_rejected()
    {
        var (_, incident) = await SeedConfidentialIncidentAsync();

        var response = await Client.PostAsJsonAsync(
            $"/api/v1/incidents/{incident.Reference}/identity-reveal",
            new { reason = "Investigating." });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    // ATDD-REP05-002 — P0 — RED: RevealIdentityCommandHandler is unimplemented (throws NotImplementedException -> 500)
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when implementing RevealIdentityCommandHandler.")]
    public async Task Authorized_caller_with_a_reason_can_reveal_identity()
    {
        var (submitter, incident) = await SeedConfidentialIncidentAsync();
        var token = JwtTestTokenFactory.IssueToken(Guid.NewGuid(), "governance1", [RoleName.MonitoringGovernance]);
        Client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await Client.PostAsJsonAsync(
            $"/api/v1/incidents/{incident.Reference}/identity-reveal",
            new { reason = "Investigating repeated safety incidents from this submitter." });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadFromJsonAsync<RevealIdentityResponse>();
        body.Should().NotBeNull();
        body!.submitterId.Should().Be(submitter.Id);
        body.username.Should().Be(submitter.Username);
    }

    // ATDD-REP05-003 — P0 — RED: validator stub has no rules, so this currently reaches the
    // handler and gets 500, not 400
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when implementing the reason-required validation rule.")]
    public async Task Authorized_caller_without_a_reason_is_rejected_with_400()
    {
        var (_, incident) = await SeedConfidentialIncidentAsync();
        var token = JwtTestTokenFactory.IssueToken(Guid.NewGuid(), "governance1", [RoleName.MonitoringGovernance]);
        Client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await Client.PostAsJsonAsync(
            $"/api/v1/incidents/{incident.Reference}/identity-reveal",
            new { reason = "" });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    // ATDD-REP05-006 — P0 — RED: handler never writes anything (throws before any DB work)
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when RevealIdentityCommandHandler writes identity_access_audit.")]
    public async Task Successful_reveal_writes_exactly_one_identity_access_audit_row()
    {
        var (_, incident) = await SeedConfidentialIncidentAsync();
        Guid actorId = Guid.NewGuid();
        var token = JwtTestTokenFactory.IssueToken(actorId, "governance1", [RoleName.MonitoringGovernance]);
        Client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        const string reason = "Investigating repeated safety incidents from this submitter.";
        var beforeCall = DateTime.UtcNow;

        var response = await Client.PostAsJsonAsync(
            $"/api/v1/incidents/{incident.Reference}/identity-reveal",
            new { reason });

        response.StatusCode.Should().Be(HttpStatusCode.OK);

        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();
        var auditRows = await db.IdentityAccessAudits
            .Where(a => a.IncidentId == incident.Id)
            .ToListAsync();

        auditRows.Should().ContainSingle();
        auditRows[0].ActorId.Should().Be(actorId);
        auditRows[0].Reason.Should().Be(reason);
        auditRows[0].AccessedAtUtc.Should().BeOnOrAfter(beforeCall).And.BeOnOrBefore(DateTime.UtcNow);
    }

    // ATDD-REP05-007 — P1 — RED: same underlying gap as -006, verifies the log isn't
    // an upsert/last-access-only record (GOV-08 requires a reviewable log of every view)
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when RevealIdentityCommandHandler writes identity_access_audit.")]
    public async Task Two_authorized_reveals_of_the_same_incident_each_write_their_own_audit_row()
    {
        var (_, incident) = await SeedConfidentialIncidentAsync();

        var firstActorId = Guid.NewGuid();
        Client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", JwtTestTokenFactory.IssueToken(firstActorId, "governance1", [RoleName.MonitoringGovernance]));
        await Client.PostAsJsonAsync($"/api/v1/incidents/{incident.Reference}/identity-reveal", new { reason = "First review." });

        var secondActorId = Guid.NewGuid();
        Client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer", JwtTestTokenFactory.IssueToken(secondActorId, "admin1", [RoleName.Administrator]));
        await Client.PostAsJsonAsync($"/api/v1/incidents/{incident.Reference}/identity-reveal", new { reason = "Second, independent review." });

        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();
        var auditRows = await db.IdentityAccessAudits.Where(a => a.IncidentId == incident.Id).ToListAsync();

        auditRows.Should().HaveCount(2);
        auditRows.Should().Contain(a => a.ActorId == firstActorId);
        auditRows.Should().Contain(a => a.ActorId == secondActorId);
    }

    // ATDD-REP05-008 — P1 — RED: handler throws before checking existence, so this
    // currently returns 500, not 404, and (correctly) no audit row should ever exist for it
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when RevealIdentityCommandHandler checks incident existence.")]
    public async Task Reveal_for_a_nonexistent_incident_returns_404_and_writes_no_audit_row()
    {
        var token = JwtTestTokenFactory.IssueToken(Guid.NewGuid(), "governance1", [RoleName.MonitoringGovernance]);
        Client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await Client.PostAsJsonAsync(
            "/api/v1/incidents/FS-2026-DOES-NOT-EXIST/identity-reveal",
            new { reason = "Investigating." });

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);

        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();
        (await db.IdentityAccessAudits.AnyAsync()).Should().BeFalse();
    }

    private async Task<(AppUser Submitter, Incident Incident)> SeedConfidentialIncidentAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();

        var submitter = UserFactory.Create();
        db.Users.Add(submitter);
        var incident = IncidentFactory.Create(submitter.Id, isConfidential: true);
        db.Incidents.Add(incident);
        await db.SaveChangesAsync();

        return (submitter, incident);
    }

    private sealed record RevealIdentityResponse(Guid submitterId, string? username, string? displayName);
}
