using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Entities;

namespace FactoryShield.Infrastructure.Persistence;

/// <summary>
/// Infrastructure-layer implementation of <see cref="IUnitOfWork"/>. Lets the
/// SLA + notification workers persist <c>TimelineEvent</c>s without taking a
/// direct dependency on <c>FactoryShieldDbContext</c>.
/// </summary>
public sealed class UnitOfWork : IUnitOfWork
{
    private readonly FactoryShieldDbContext _db;

    public UnitOfWork(FactoryShieldDbContext db) => _db = db;

    public async Task AddTimelineEventAsync(TimelineEvent timelineEvent, CancellationToken ct = default)
        => await _db.TimelineEvents.AddAsync(timelineEvent, ct);

    public Task<int> SaveChangesAsync(CancellationToken ct = default)
        => _db.SaveChangesAsync(ct);
}
