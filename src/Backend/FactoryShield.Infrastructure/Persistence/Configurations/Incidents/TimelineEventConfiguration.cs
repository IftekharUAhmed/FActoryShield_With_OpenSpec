using FactoryShield.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Incidents;

/// <summary>
/// EF Core Fluent API mapping for <see cref="TimelineEvent"/> (PRD §10.3 — timeline_events).
/// These rows are INSERT-ONLY for application roles per §10.4 / §15.4; enforced at the
/// repository boundary (no Update/Delete methods exposed) and via database permissions.
/// </summary>
public sealed class TimelineEventConfiguration : IEntityTypeConfiguration<TimelineEvent>
{
    public void Configure(EntityTypeBuilder<TimelineEvent> b)
    {
        b.ToTable("timeline_events");

        b.HasKey(x => x.Id);

        b.Property(x => x.IncidentId).IsRequired();
        b.Property(x => x.EventType).HasConversion<int>().IsRequired();
        b.Property(x => x.ActorId);

        b.Property(x => x.OccurredAtUtc).IsRequired();

        b.Property(x => x.BeforeState).HasMaxLength(4000);
        b.Property(x => x.AfterState).HasMaxLength(4000);
        b.Property(x => x.RelatedEntityId);
        b.Property(x => x.Summary).HasMaxLength(1000);
        b.Property(x => x.SourceMetadata).HasMaxLength(2000);

        b.HasOne(x => x.Incident)
            .WithMany(i => i.TimelineEvents)
            .HasForeignKey(x => x.IncidentId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(x => x.Actor)
            .WithMany()
            .HasForeignKey(x => x.ActorId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => new { x.IncidentId, x.OccurredAtUtc });
        b.HasIndex(x => x.EventType);
    }
}
