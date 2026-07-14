using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Incidents;

/// <summary>
/// EF Core Fluent API mapping for <see cref="Incident"/>.
/// PRD Tables 10.1 / 10.3 — incidents is the canonical aggregate root.
/// </summary>
public sealed class IncidentConfiguration : IEntityTypeConfiguration<Incident>
{
    public void Configure(EntityTypeBuilder<Incident> b)
    {
        b.ToTable("incidents");

        b.HasKey(x => x.Id);

        b.Property(x => x.Reference)
            .HasMaxLength(50)
            .IsRequired();

        b.HasIndex(x => x.Reference).IsUnique();

        b.Property(x => x.Category)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.Severity)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.Status)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.FactoryId).IsRequired();
        b.Property(x => x.DepartmentId);
        b.Property(x => x.LineId);
        b.Property(x => x.AreaId);
        b.Property(x => x.MachineId);
        b.Property(x => x.QrCodeId);

        b.Property(x => x.Description)
            .HasMaxLength(4000)
            .IsRequired();

        b.Property(x => x.LocationText)
            .HasMaxLength(500);

        b.Property(x => x.ObservedAtUtc).IsRequired();
        b.Property(x => x.SubmittedAtUtc).IsRequired();
        b.Property(x => x.UpdatedAtUtc);

        b.Property(x => x.SubmitterId).IsRequired();
        b.Property(x => x.IsConfidential).IsRequired();
        b.Property(x => x.AffectedPersonReference).HasMaxLength(255);
        b.Property(x => x.IdempotencyKey).HasMaxLength(100);

        b.HasIndex(x => x.IdempotencyKey);

        b.Property(x => x.ApproverId);
        b.Property(x => x.ResolverId);

        b.Property(x => x.SlaStage)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.SlaDueAtUtc);

        // Optimistic concurrency token — exposed as xmin-style row version via uint backing.
        b.Property(x => x.ConcurrencyToken)
            .IsRowVersion()
            .IsConcurrencyToken();

        // --- Relationships ---

        b.HasOne(x => x.Submitter)
            .WithMany()
            .HasForeignKey(x => x.SubmitterId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.Approver)
            .WithMany()
            .HasForeignKey(x => x.ApproverId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.Resolver)
            .WithMany()
            .HasForeignKey(x => x.ResolverId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasMany(x => x.TimelineEvents)
            .WithOne(t => t.Incident)
            .HasForeignKey(t => t.IncidentId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasMany(x => x.CorrectiveActions)
            .WithOne(c => c.Incident)
            .HasForeignKey(c => c.IncidentId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasMany(x => x.EvidenceFiles)
            .WithOne(e => e.Incident)
            .HasForeignKey(e => e.IncidentId)
            .OnDelete(DeleteBehavior.Cascade);

        // Performance indexes for common query patterns (PRD 10.4 / 11 — list APIs, SLA filters).
        b.HasIndex(x => x.FactoryId);
        b.HasIndex(x => x.Status);
        b.HasIndex(x => x.Severity);
        b.HasIndex(x => x.SubmitterId);
        b.HasIndex(x => new { x.FactoryId, x.Status });
        b.HasIndex(x => new { x.SlaStage, x.SlaDueAtUtc });

        // Supports Reports incident-trend queries (range scans on SubmittedAtUtc
        // and the factory-scoped variant).
        b.HasIndex(x => x.SubmittedAtUtc);
        b.HasIndex(x => new { x.FactoryId, x.SubmittedAtUtc });
    }
}
