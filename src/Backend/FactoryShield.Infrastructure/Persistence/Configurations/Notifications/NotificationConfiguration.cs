using FactoryShield.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Notifications;

/// <summary>
/// EF Core mapping for the notification log (PRD §14 delivery / retry rules).
/// </summary>
public sealed class NotificationConfiguration : IEntityTypeConfiguration<Notification>
{
    public void Configure(EntityTypeBuilder<Notification> b)
    {
        b.ToTable("notifications");

        b.HasKey(x => x.Id);

        b.Property(x => x.Kind).HasConversion<int>().IsRequired();
        b.Property(x => x.Severity).HasConversion<int>().IsRequired();

        b.Property(x => x.RecipientUserId).IsRequired();
        b.Property(x => x.Subject).HasMaxLength(255).IsRequired();
        b.Property(x => x.Body).HasMaxLength(4000).IsRequired();

        b.Property(x => x.IncidentId);
        b.Property(x => x.IncidentReference).HasMaxLength(50);
        b.Property(x => x.CapaId);

        b.Property(x => x.Channel).HasMaxLength(50);
        b.Property(x => x.DeliveryStatus).HasConversion<int>().IsRequired();
        b.Property(x => x.LastError).HasMaxLength(2000);
        b.Property(x => x.AttemptCount).IsRequired();

        b.Property(x => x.CreatedAtUtc).IsRequired();
        b.Property(x => x.DeliveredAtUtc);

        b.HasOne(x => x.Recipient)
            .WithMany()
            .HasForeignKey(x => x.RecipientUserId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(x => x.RecipientUserId);
        b.HasIndex(x => x.IncidentReference);
        b.HasIndex(x => new { x.DeliveryStatus, x.CreatedAtUtc });
    }
}
