using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FactoryShield.Infrastructure.Identity;

/// <summary>
/// Generates deterministic, year-prefixed incident references such as
/// "FS-2026-000123". Uniqueness is enforced by the unique index on the
/// <see cref="Domain.Entities.Incident.Reference"/> column.
/// </summary>
public sealed class IncidentReferenceGenerator : IIncidentReferenceGenerator
{
    private readonly FactoryShieldDbContext _db;
    private static readonly object Lock = new();

    public IncidentReferenceGenerator(FactoryShieldDbContext db) => _db = db;

    public async Task<string> NextAsync(CancellationToken cancellationToken = default)
    {
        var year = DateTime.UtcNow.Year;
        var prefix = $"FS-{year}-";

        // Find the highest sequence for the year and add 1.
        var latest = await _db.Incidents
            .AsNoTracking()
            .Where(i => i.Reference.StartsWith(prefix))
            .OrderByDescending(i => i.Reference)
            .Select(i => i.Reference)
            .FirstOrDefaultAsync(cancellationToken);

        var nextSeq = 1;
        if (!string.IsNullOrEmpty(latest) && latest.Length >= prefix.Length + 6)
        {
            var tail = latest.Substring(prefix.Length);
            if (int.TryParse(tail, out var parsed))
                nextSeq = parsed + 1;
        }

        return $"{prefix}{nextSeq:D6}";
    }
}
