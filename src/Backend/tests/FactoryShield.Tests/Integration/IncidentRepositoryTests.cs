using FactoryShield.Domain.Enums;
using FactoryShield.Infrastructure.Repositories;
using FactoryShield.Tests.Fixtures;
using FactoryShield.Tests.TestData.Factories;
using FluentAssertions;
using Xunit;

namespace FactoryShield.Tests.Integration;

/// <summary>
/// Repository tests against a real Postgres instance (Testcontainers) — exercises
/// EF Core mapping, unique-reference constraint, and idempotency-key lookup exactly
/// as production Npgsql behaves. Avoids EF Core InMemory here on purpose: InMemory
/// does not enforce the unique index on Incident.Reference, which is the exact
/// invariant PRD DATA-1 (offline sync / duplicate incident prevention) depends on.
/// </summary>
public sealed class IncidentRepositoryTests : IntegrationTestBase
{
    public IncidentRepositoryTests(PostgresContainerFixture fixture) : base(fixture)
    {
    }

    [Fact]
    public async Task AddAsync_then_GetByReferenceAsync_round_trips_the_incident()
    {
        var repository = new IncidentRepository(Db);
        var submitter = UserFactory.Create();
        Db.Users.Add(submitter);
        await Db.SaveChangesAsync();

        var incident = IncidentFactory.Create(submitter.Id, reference: "FS-2026-000001");
        await repository.AddAsync(incident);
        await repository.SaveChangesAsync();

        var found = await repository.GetByReferenceAsync("FS-2026-000001");

        found.Should().NotBeNull();
        found!.Id.Should().Be(incident.Id);
        found.SubmitterId.Should().Be(submitter.Id);
        found.Status.Should().Be(IncidentStatus.Submitted);
    }

    [Fact]
    public async Task ReferenceExistsAsync_returns_false_for_an_unused_reference()
    {
        var repository = new IncidentRepository(Db);

        var exists = await repository.ReferenceExistsAsync("FS-2026-999999");

        exists.Should().BeFalse();
    }

    [Fact]
    public async Task FindByIdempotencyKeyAsync_finds_the_incident_that_used_that_key()
    {
        var repository = new IncidentRepository(Db);
        var submitter = UserFactory.Create();
        Db.Users.Add(submitter);
        await Db.SaveChangesAsync();

        var idempotencyKey = Guid.NewGuid().ToString();
        var incident = IncidentFactory.Create(submitter.Id, idempotencyKey: idempotencyKey);
        await repository.AddAsync(incident);
        await repository.SaveChangesAsync();

        var found = await repository.FindByIdempotencyKeyAsync(idempotencyKey);

        found.Should().NotBeNull();
        found!.Id.Should().Be(incident.Id);
    }

    [Fact]
    public async Task AddAsync_with_duplicate_reference_violates_the_unique_index_on_save()
    {
        var repository = new IncidentRepository(Db);
        var submitter = UserFactory.Create();
        Db.Users.Add(submitter);
        await Db.SaveChangesAsync();

        await repository.AddAsync(IncidentFactory.Create(submitter.Id, reference: "FS-2026-DUPLICATE"));
        await repository.SaveChangesAsync();

        await repository.AddAsync(IncidentFactory.Create(submitter.Id, reference: "FS-2026-DUPLICATE"));
        var act = () => repository.SaveChangesAsync();

        await act.Should().ThrowAsync<Microsoft.EntityFrameworkCore.DbUpdateException>();
    }
}
