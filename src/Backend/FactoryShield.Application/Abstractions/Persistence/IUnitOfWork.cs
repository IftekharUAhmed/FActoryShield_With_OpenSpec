using FactoryShield.Domain.Entities;

namespace FactoryShield.Application.Abstractions.Persistence;

/// <summary>
/// Unit-of-work boundary used by SLA + notification background jobs. The
/// Application layer never touches <c>DbContext</c> directly; this is the
/// narrow surface the workers need to compose timeline events alongside
/// state mutations (PRD §10.4).
/// </summary>
public interface IUnitOfWork
{
    Task AddTimelineEventAsync(
        TimelineEvent timelineEvent,
        CancellationToken cancellationToken = default);

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}