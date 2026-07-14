using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Incidents;

/// <summary>
/// EF Core mapping for <see cref="EvidenceFile"/>.
/// The bytes live in object storage; this row is the durable metadata record
/// per PRD §10.3 (evidence_files) and §17 "Evidence — Object storage".
/// </summary>
public sealed class EvidenceFileConfiguration : IEntityTypeConfiguration<EvidenceFile>
{
    public void Configure(EntityTypeBuilder<EvidenceFile> b)
    {
        b.ToTable("evidence_files");

        b.HasKey(x => x.Id);

        b.Property(x => x.IncidentId).IsRequired();

        b.Property(x => x.StorageKey)
            .HasMaxLength(500)
            .IsRequired();

        b.Property(x => x.Bucket)
            .HasMaxLength(100)
            .IsRequired();

        b.Property(x => x.FileName)
            .HasMaxLength(255)
            .IsRequired();

        b.Property(x => x.ContentType)
            .HasMaxLength(200)
            .IsRequired();

        b.Property(x => x.SizeBytes).IsRequired();
        b.Property(x => x.ContentHashSha256).HasMaxLength(64).IsRequired();

        b.Property(x => x.Visibility)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.UploadStatus)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.ScanStatus)
            .HasConversion<int>()
            .IsRequired();

        b.Property(x => x.UploadedById);
        b.Property(x => x.CreatedAtUtc).IsRequired();
        b.Property(x => x.ValidatedAtUtc);
        b.Property(x => x.RetryCount).IsRequired();

        b.HasOne(x => x.Incident)
            .WithMany(i => i.EvidenceFiles)
            .HasForeignKey(x => x.IncidentId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(x => x.UploadedBy)
            .WithMany()
            .HasForeignKey(x => x.UploadedById)
            .OnDelete(DeleteBehavior.Restrict);

        // Lookups for governance / listing evidence by status + factory.
        b.HasIndex(x => x.IncidentId);
        b.HasIndex(x => x.ContentHashSha256);
        b.HasIndex(x => x.UploadStatus);
    }
}
