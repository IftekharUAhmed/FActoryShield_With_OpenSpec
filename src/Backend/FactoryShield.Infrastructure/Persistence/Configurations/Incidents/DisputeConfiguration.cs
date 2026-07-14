using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Incidents;

/// <summary>
/// EF Core mapping for <see cref="Dispute"/> (PRD §10.3 disputes).
/// Lifecycle transitions are domain-driven (<see cref="Dispute.Uphold"/>,
/// <see cref="Dispute.Reject"/>, etc.) so the repository only needs the
/// append + read-side surface area; there is no public Update path.
/// </summary>
public sealed class DisputeConfiguration : IEntityTypeConfiguration<Dispute>
{
    public void Configure(EntityTypeBuilder<Dispute> b)
    {
        b.ToTable("disputes");

        b.HasKey(x => x.Id);

        b.Property(x => x.IncidentId).IsRequired();
        b.Property(x => x.RaisedById).IsRequired();

        b.Property(x => x.Target)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.Reason)
            .HasMaxLength(4000)
            .IsRequired();

        b.Property(x => x.Status)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.DecisionNote).HasMaxLength(4000);
        b.Property(x => x.DecidedById);
        b.Property(x => x.DecidedAtUtc);

        b.Property(x => x.CreatedAtUtc).IsRequired();
        b.Property(x => x.UpdatedAtUtc).IsRequired();

        b.HasOne(x => x.Incident)
            .WithMany(i => i.Disputes)
            .HasForeignKey(x => x.IncidentId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(x => x.RaisedBy)
            .WithMany()
            .HasForeignKey(x => x.RaisedById)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.DecidedBy)
            .WithMany()
            .HasForeignKey(x => x.DecidedById)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => x.IncidentId);
        b.HasIndex(x => x.Status);
        b.HasIndex(x => new { x.IncidentId, x.Status });
    }
}