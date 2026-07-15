using Bogus;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;

namespace FactoryShield.Tests.TestData.Factories;

/// <summary>
/// Builds <see cref="Incident"/> aggregates with unique references by default.
/// Reference collisions would mask real uniqueness-constraint bugs (PRD DATA-1:
/// offline sync / duplicate incident prevention), so every call generates a
/// fresh reference unless a test explicitly overrides it to assert dedup behavior.
/// </summary>
public static class IncidentFactory
{
    private static readonly Faker Faker = new();

    public static Incident Create(
        Guid submitterId,
        Guid? factoryId = null,
        string? reference = null,
        IncidentCategory category = IncidentCategory.Safety,
        Severity severity = Severity.Medium,
        string? description = null,
        DateTime? observedAtUtc = null,
        bool isConfidential = false,
        string? idempotencyKey = null) =>
        new(
            reference: reference ?? $"FS-{DateTime.UtcNow:yyyy}-{Faker.Random.Number(100000, 999999)}",
            category: category,
            severity: severity,
            factoryId: factoryId ?? Guid.NewGuid(),
            description: description ?? Faker.Lorem.Sentence(),
            observedAtUtc: observedAtUtc ?? DateTime.UtcNow,
            submitterId: submitterId,
            isConfidential: isConfidential,
            idempotencyKey: idempotencyKey);
}
