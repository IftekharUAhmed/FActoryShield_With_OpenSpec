using FactoryShield.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FactoryShield.Infrastructure.Persistence.Configurations.Identity;

public sealed class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
{
    public void Configure(EntityTypeBuilder<AppUser> b)
    {
        b.ToTable("app_users");

        b.HasKey(x => x.Id);

        b.Property(x => x.ExternalSubject).HasMaxLength(255);
        b.HasIndex(x => x.ExternalSubject).IsUnique().HasFilter("\"ExternalSubject\" IS NOT NULL");

        b.Property(x => x.Username).HasMaxLength(100);
        b.HasIndex(x => x.Username).IsUnique().HasFilter("\"Username\" IS NOT NULL");

        b.Property(x => x.Email).HasMaxLength(255);
        b.HasIndex(x => x.Email).IsUnique().HasFilter("\"Email\" IS NOT NULL");

        b.Property(x => x.PasswordHash).HasMaxLength(500);
        b.Property(x => x.DisplayName).HasMaxLength(255);

        b.Property(x => x.PrimaryFactoryId);
        b.Property(x => x.IsActive).IsRequired();
        b.Property(x => x.CreatedAtUtc).IsRequired();
        b.Property(x => x.LastLoginAtUtc);

        b.HasMany(x => x.Roles)
            .WithOne(ur => ur.User)
            .HasForeignKey(ur => ur.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class RoleConfiguration : IEntityTypeConfiguration<Role>
{
    public void Configure(EntityTypeBuilder<Role> b)
    {
        b.ToTable("roles");

        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasConversion<int>().IsRequired();
        b.HasIndex(x => x.Name).IsUnique();
        b.Property(x => x.DisplayName).HasMaxLength(100);
        b.Property(x => x.Description).HasMaxLength(500);
        b.Property(x => x.CreatedAtUtc).IsRequired();

        b.HasMany(x => x.UserRoles)
            .WithOne(ur => ur.Role)
            .HasForeignKey(ur => ur.RoleId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class UserRoleConfiguration : IEntityTypeConfiguration<UserRole>
{
    public void Configure(EntityTypeBuilder<UserRole> b)
    {
        b.ToTable("user_roles");

        b.HasKey(x => x.Id);
        b.Property(x => x.UserId).IsRequired();
        b.Property(x => x.RoleId).IsRequired();
        b.Property(x => x.ScopeFactoryId);
        b.Property(x => x.GrantedAtUtc).IsRequired();

        b.HasIndex(x => new { x.UserId, x.RoleId, x.ScopeFactoryId }).IsUnique();
    }
}
