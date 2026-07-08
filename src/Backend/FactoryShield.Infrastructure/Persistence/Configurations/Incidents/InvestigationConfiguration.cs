using FactoryShield.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Incidents;

/// <summary>
/// EF Core Fluent API mapping for <see cref="Investigation"/>.
/// PRD §8.3, RES-03 — investigation notes, root cause, findings, risk level,
/// immediate action, lessons learned, and checklist completion state.
/// </summary>
public sealed class InvestigationConfiguration : IEntityTypeConfiguration<Investigation>
{
    public void Configure(EntityTypeBuilder<Investigation> b)
    {
        b.ToTable("investigations");

        b.HasKey(x => x.Id);

        b.Property(x => x.Notes).HasMaxLength(4000);
        b.Property(x => x.Findings).HasMaxLength(4000);
        b.Property(x => x.ImmediateAction).HasMaxLength(2000);
        b.Property(x => x.LessonsLearned).HasMaxLength(2000);
        b.Property(x => x.RootCause).HasMaxLength(2000);

        b.Property(x => x.RiskLevel)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.ChecklistCompleted).IsRequired();
        b.Property(x => x.CreatedAtUtc).IsRequired();
        b.Property(x => x.UpdatedAtUtc).IsRequired();

        b.HasOne(x => x.Incident)
            .WithMany()
            .HasForeignKey(x => x.IncidentId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(x => x.Investigator)
            .WithMany()
            .HasForeignKey(x => x.InvestigatorId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => x.IncidentId).IsUnique();
    }
}