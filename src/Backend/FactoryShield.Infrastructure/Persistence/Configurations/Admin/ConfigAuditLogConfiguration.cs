using FactoryShield.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Admin;

public sealed class ConfigAuditLogConfiguration : IEntityTypeConfiguration<ConfigAuditLog>
{
    public void Configure(EntityTypeBuilder<ConfigAuditLog> b)
    {
        b.ToTable("config_audit_log");
        b.HasKey(x => x.Id);

        b.Property(x => x.EntityType).HasMaxLength(50).IsRequired();
        b.Property(x => x.Action).HasMaxLength(50).IsRequired();
        b.Property(x => x.OccurredAtUtc).IsRequired();

        // Store before/after values as opaque text (PRD §15.4 — full context).
        b.Property(x => x.BeforeValue).HasColumnType("text");
        b.Property(x => x.AfterValue).HasColumnType("text");
        b.Property(x => x.Summary).HasMaxLength(2000);
        b.Property(x => x.SourceMetadata).HasColumnType("text");

        b.HasOne(x => x.Actor)
            .WithMany()
            .HasForeignKey(x => x.ActorId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.CoSigner)
            .WithMany()
            .HasForeignKey(x => x.CoSignerId)
            .OnDelete(DeleteBehavior.Restrict);

        // Insert-only enforcement via DB role is a future migration (PRD §10.4).
        // Application code never updates these rows.
        b.HasIndex(x => new { x.EntityType, x.EntityId });
        b.HasIndex(x => x.ActorId);
        b.HasIndex(x => x.OccurredAtUtc);
    }
}