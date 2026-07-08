using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Incidents;

/// <summary>
/// EF Core Fluent API mapping for <see cref="CorrectiveAction"/> (PRD §10.3 — corrective_actions).
/// </summary>
public sealed class CorrectiveActionConfiguration : IEntityTypeConfiguration<CorrectiveAction>
{
    public void Configure(EntityTypeBuilder<CorrectiveAction> b)
    {
        b.ToTable("corrective_actions");

        b.HasKey(x => x.Id);

        b.Property(x => x.IncidentId).IsRequired();
        b.Property(x => x.Title).HasMaxLength(255).IsRequired();
        b.Property(x => x.Description).HasMaxLength(4000);

        b.Property(x => x.Status).HasConversion<int>().IsRequired();
        b.Property(x => x.Priority).HasConversion<int>().IsRequired();

        b.Property(x => x.OwnerId).IsRequired();
        b.Property(x => x.DueAtUtc);

        b.Property(x => x.CompletionPercentage).IsRequired();
        b.Property(x => x.VerificationMethod).HasMaxLength(255);
        b.Property(x => x.EstimatedCost).HasColumnType("numeric(18,2)");

        b.Property(x => x.CreatedAtUtc).IsRequired();
        b.Property(x => x.CompletedAtUtc);
        b.Property(x => x.VerifiedAtUtc);
        b.Property(x => x.VerifiedById);

        b.HasOne(x => x.Incident)
            .WithMany(i => i.CorrectiveActions)
            .HasForeignKey(x => x.IncidentId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(x => x.Owner)
            .WithMany()
            .HasForeignKey(x => x.OwnerId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.VerifiedBy)
            .WithMany()
            .HasForeignKey(x => x.VerifiedById)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => new { x.IncidentId, x.Status });
        b.HasIndex(x => x.OwnerId);
        b.HasIndex(x => x.DueAtUtc);
    }
}
