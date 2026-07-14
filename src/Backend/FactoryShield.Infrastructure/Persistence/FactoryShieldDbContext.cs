using FactoryShield.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FactoryShield.Infrastructure.Persistence;

/// <summary>
/// Application DbContext for FactoryShield. Maps Domain aggregates to PostgreSQL tables.
/// All mapping happens here through <see cref="IEntityTypeConfiguration{TEntity}"/> classes — the
/// entity POCOs themselves stay persistence-ignorant so the Domain layer remains pure.
/// </summary>
public sealed class FactoryShieldDbContext : DbContext
{
    public FactoryShieldDbContext(DbContextOptions<FactoryShieldDbContext> options) : base(options)
    {
    }

    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();

    public DbSet<Incident> Incidents => Set<Incident>();
    public DbSet<CorrectiveAction> CorrectiveActions => Set<CorrectiveAction>();
    public DbSet<Investigation> Investigations => Set<Investigation>();
    public DbSet<EvidenceFile> EvidenceFiles => Set<EvidenceFile>();
    public DbSet<TimelineEvent> TimelineEvents => Set<TimelineEvent>();
    public DbSet<IncidentComment> IncidentComments => Set<IncidentComment>();
    public DbSet<Dispute> Disputes => Set<Dispute>();

    public DbSet<Factory> Factories => Set<Factory>();
    public DbSet<Line> Lines => Set<Line>();
    public DbSet<Asset> Assets => Set<Asset>();
    public DbSet<QrCode> QrCodes => Set<QrCode>();

    public DbSet<ConfigAuditLog> ConfigAuditLogs => Set<ConfigAuditLog>();
    public DbSet<ReportExportLog> ReportExportLogs => Set<ReportExportLog>();

    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(FactoryShieldDbContext).Assembly);
    }
}
