using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Incidents;

/// <summary>
/// EF Core mapping for <see cref="IncidentComment"/> (PRD §10.3 comments).
/// Append-only by application contract — no DbSet.Update / Delete methods
/// are surfaced in the repository so the timeline audit rule from
/// PRD §10.4 / §15.4 carries over to the conversation surface.
/// </summary>
public sealed class IncidentCommentConfiguration : IEntityTypeConfiguration<IncidentComment>
{
    public void Configure(EntityTypeBuilder<IncidentComment> b)
    {
        b.ToTable("incident_comments");

        b.HasKey(x => x.Id);

        b.Property(x => x.IncidentId).IsRequired();
        b.Property(x => x.AuthorId).IsRequired();

        b.Property(x => x.Body)
            .HasMaxLength(4000)
            .IsRequired();

        b.Property(x => x.Visibility)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.CreatedAtUtc).IsRequired();
        b.Property(x => x.ParentCommentId);

        b.HasOne(x => x.Incident)
            .WithMany(i => i.Comments)
            .HasForeignKey(x => x.IncidentId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(x => x.Author)
            .WithMany()
            .HasForeignKey(x => x.AuthorId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.ParentComment)
            .WithMany()
            .HasForeignKey(x => x.ParentCommentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Indexes for the per-incident list view (TAB Comments, GOV-01).
        b.HasIndex(x => x.IncidentId);
        b.HasIndex(x => new { x.IncidentId, x.CreatedAtUtc });
    }
}