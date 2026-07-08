using FactoryShield.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Reports;

public sealed class ReportExportLogConfiguration : IEntityTypeConfiguration<ReportExportLog>
{
    public void Configure(EntityTypeBuilder<ReportExportLog> b)
    {
        b.ToTable("report_exports");
        b.HasKey(x => x.Id);

        b.Property(x => x.ReportKey).HasMaxLength(100).IsRequired();
        b.Property(x => x.Format).HasMaxLength(20).IsRequired();
        b.Property(x => x.FiltersJson).HasColumnType("text");
        b.Property(x => x.GeneratedFileReference).HasMaxLength(500);
        b.Property(x => x.IncludesConfidentialData).IsRequired();
        b.Property(x => x.RequestedAtUtc).IsRequired();
        b.Property(x => x.CompletedAtUtc);
        b.Property(x => x.Status).HasMaxLength(50);

        b.HasOne(x => x.Actor)
            .WithMany()
            .HasForeignKey(x => x.ActorId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => new { x.ReportKey, x.RequestedAtUtc });
        b.HasIndex(x => x.ActorId);
    }
}