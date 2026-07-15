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
/// ATDD scaffold for APR-03 (claim locking / concurrent same-level claim-decision).
/// See _bmad-output/test-artifacts/atdd-checklist-apr-03-concurrent-claim-lock.md.
///
/// Unlike the REP-05 ATDD batch, this is NOT a total implementation gap — the
/// handlers (ClaimApprovalCommandHandler etc.) already implement the right domain
/// logic and throw InvalidOperationException on a losing claim/duplicate decision.
/// The bugs are: (1) ApproverController.Claim/Approve/Reject have no try/catch
/// mapping that exception to 409 (unlike IncidentsController.Close, which does),
/// so callers currently get 500; and (2) the losing path in the handler re-throws
/// before ever writing a TimelineEvent, so the rejected attempt is never audited —
/// contradicting APR-03's "...and are audited." No new production stub types were
/// needed to write these tests; they fail for real behavioral reasons already.
/// </summary>
public sealed class ConcurrentClaimAndDecisionAcceptanceTests : ApiTestBase
{
    public ConcurrentClaimAndDecisionAcceptanceTests(PostgresContainerFixture fixture) : base(fixture)
    {
    }

    // ATDD-APR03-001 — P0 — RED: controller has no catch mapping InvalidOperationException -> 409
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when ApproverController.Claim maps the conflict to 409.")]
    public async Task Second_approvers_claim_on_an_already_claimed_incident_returns_409_not_500()
    {
        var (_, incident) = await SeedClaimableIncidentAsync();
        var approverAId = await SeedApproverAsync("approver-a");
        var approverBId = await SeedApproverAsync("approver-b");

        var first = await ClaimAsAsync(incident.Reference, approverAId, "approver-a");
        var second = await ClaimAsAsync(incident.Reference, approverBId, "approver-b");

        first.StatusCode.Should().Be(HttpStatusCode.OK);
        second.StatusCode.Should().Be(HttpStatusCode.Conflict);
    }

    // ATDD-APR03-002 — P0 — RED: handler re-throws before AddTimelineEventAsync ever runs for the loser
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when the losing claim attempt writes its own audit record.")]
    public async Task Losing_claim_attempt_writes_its_own_audit_record()
    {
        var (_, incident) = await SeedClaimableIncidentAsync();
        var winnerId = await SeedApproverAsync("winner");
        var loserId = await SeedApproverAsync("loser");

        await ClaimAsAsync(incident.Reference, winnerId, "winner");
        var losingResponse = await ClaimAsAsync(incident.Reference, loserId, "loser");

        losingResponse.StatusCode.Should().Be(HttpStatusCode.Conflict);

        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();
        var loserAuditRow = await db.TimelineEvents
            .FirstOrDefaultAsync(t => t.IncidentId == incident.Id && t.ActorId == loserId);

        loserAuditRow.Should().NotBeNull(
            "APR-03 requires duplicate claim attempts to be audited, not just rejected silently");
    }

    // ATDD-APR03-003 — P0 — RED: exercises the real ConcurrencyToken/DB behavior under
    // actual parallel load, not just two sequential calls
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when ApproverController.Claim maps the conflict to 409.")]
    public async Task N_simultaneous_claims_on_the_same_incident_yield_exactly_one_winner()
    {
        var (_, incident) = await SeedClaimableIncidentAsync();
        const int concurrentApprovers = 5;

        var approverIds = new Guid[concurrentApprovers];
        for (var i = 0; i < concurrentApprovers; i++)
        {
            approverIds[i] = await SeedApproverAsync($"approver{i}");
        }

        var tasks = Enumerable.Range(0, concurrentApprovers)
            .Select(i => ClaimAsAsync(incident.Reference, approverIds[i], $"approver{i}"))
            .ToArray();
        var responses = await Task.WhenAll(tasks);

        responses.Count(r => r.StatusCode == HttpStatusCode.OK).Should().Be(1);
        responses.Count(r => r.StatusCode == HttpStatusCode.Conflict).Should().Be(concurrentApprovers - 1);
        responses.Should().NotContain(r => r.StatusCode == HttpStatusCode.InternalServerError,
            "a losing claim under real concurrent load must return 409, never an unhandled 500");
    }

    // ATDD-APR03-004 — P1 (user-confirmed in-scope) — RED: same missing try/catch, triggered
    // via the "cannot be approved in status {Status}" guard instead of the claim-lock guard
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when ApproverController.Approve maps the conflict to 409.")]
    public async Task Calling_approve_twice_on_the_same_incident_returns_409_on_the_second_call()
    {
        var (_, incident) = await SeedClaimableIncidentAsync();
        var approverId = await SeedApproverAsync("approver1");
        var resolverId = await SeedResolverAsync();
        await ClaimAsAsync(incident.Reference, approverId, "approver1");

        var first = await PostAsApproverAsync(
            $"/api/v1/approvals/{incident.Reference}/approve", approverId, "approver1", new { resolverId });
        var second = await PostAsApproverAsync(
            $"/api/v1/approvals/{incident.Reference}/approve", approverId, "approver1", new { resolverId });

        first.StatusCode.Should().Be(HttpStatusCode.OK);
        second.StatusCode.Should().Be(HttpStatusCode.Conflict);
    }

    // ATDD-APR03-005 — P1 (user-confirmed in-scope) — RED: same root cause, exercised via Reject
    [Fact(Skip = "ATDD RED-PHASE scaffold — remove Skip when ApproverController.Reject maps the conflict to 409.")]
    public async Task Non_claiming_approver_attempting_to_reject_returns_409_not_500()
    {
        var (_, incident) = await SeedClaimableIncidentAsync();
        var claimerId = await SeedApproverAsync("claimer");
        await ClaimAsAsync(incident.Reference, claimerId, "claimer");

        var otherApproverId = await SeedApproverAsync("other-approver");
        var response = await PostAsApproverAsync(
            $"/api/v1/approvals/{incident.Reference}/reject",
            otherApproverId,
            "other-approver",
            new { reason = "Not the claimer, but attempting to decide anyway." });

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
    }

    // ATDD-APR03-006 — P2 — expected to ALREADY PASS: the loser's transaction never
    // commits regardless of what status code it receives, so winner state integrity
    // should hold today. Kept active (not skipped) as real regression coverage.
    //
    // NOTE ON NAMING: despite the historical "concurrent" framing, this test issues
    // its two claim calls fully sequentially (await, then await) — there is no
    // ordering ambiguity to get wrong here, since nothing overlaps. It verifies state
    // integrity after a *subsequent* losing claim, not concurrent-request behavior.
    // The real concurrency case is ATDD-APR03-003 (Task.WhenAll) — don't read this
    // test as double coverage of that.
    [Fact]
    public async Task Winning_claim_state_is_unaffected_by_a_subsequent_losing_claim_attempt()
    {
        var (_, incident) = await SeedClaimableIncidentAsync();
        var winnerId = await SeedApproverAsync("winner");
        var loserId = await SeedApproverAsync("loser");

        var winnerResponse = await ClaimAsAsync(incident.Reference, winnerId, "winner");
        await ClaimAsAsync(incident.Reference, loserId, "loser");

        winnerResponse.StatusCode.Should().Be(HttpStatusCode.OK);

        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();
        var refreshed = await db.Incidents.AsNoTracking().FirstAsync(i => i.Id == incident.Id);

        refreshed.ApproverId.Should().Be(winnerId);
        refreshed.Status.Should().Be(IncidentStatus.Claimed);
    }

    private async Task<(AppUser Submitter, Incident Incident)> SeedClaimableIncidentAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();

        var submitter = UserFactory.Create();
        db.Users.Add(submitter);
        var incident = IncidentFactory.Create(submitter.Id);
        db.Incidents.Add(incident);
        await db.SaveChangesAsync();

        return (submitter, incident);
    }

    private async Task<Guid> SeedResolverAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();

        var resolver = UserFactory.Create();
        db.Users.Add(resolver);
        await db.SaveChangesAsync();

        return resolver.Id;
    }

    /// <summary>
    /// Every approver identity used in these tests must be a real, persisted AppUser
    /// row before its JWT is minted — TimelineEvent.ActorId has a real FK constraint
    /// (see TimelineEventConfiguration), so ClaimApprovalCommandHandler's SaveChangesAsync
    /// throws a Postgres FK violation (surfaced as an unhandled 500) for any actor id
    /// that doesn't exist in app_users. This bit every test in this file identically
    /// before being fixed; discovered via ATDD-APR03-006.
    ///
    /// The username argument is a readable label, not the literal persisted value — it's
    /// suffixed with a unique fragment before insert. AppUser.Username has a unique index,
    /// and several tests reuse the same label (e.g. "winner"/"loser"); since these API
    /// tests share one Postgres container with no per-test rollback, inserting the literal
    /// label twice across different test methods would violate that constraint.
    /// </summary>
    private async Task<Guid> SeedApproverAsync(string usernameLabel)
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();

        var approver = UserFactory.Create(username: $"{usernameLabel}-{Guid.NewGuid():N}");
        db.Users.Add(approver);
        await db.SaveChangesAsync();

        return approver.Id;
    }

    private Task<HttpResponseMessage> ClaimAsAsync(string reference, Guid actorId, string username) =>
        PostAsApproverAsync($"/api/v1/approvals/{reference}/claim", actorId, username);

    private async Task<HttpResponseMessage> PostAsApproverAsync(
        string path, Guid actorId, string username, object? body = null)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, path)
        {
            Content = body is null ? null : JsonContent.Create(body),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue(
            "Bearer", JwtTestTokenFactory.IssueToken(actorId, username, [RoleName.Approver]));

        return await Client.SendAsync(request);
    }
}
