using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Abstractions.Qr;
using FactoryShield.Application.Abstractions.Reports;
using FactoryShield.Application.Abstractions.Storage;
using FactoryShield.Application.BackgroundJobs;
using FactoryShield.Infrastructure.Identity;
using FactoryShield.Infrastructure.Notifications;
using FactoryShield.Infrastructure.Persistence;
using FactoryShield.Infrastructure.Persistence.Seed;
using FactoryShield.Infrastructure.Repositories;
using FactoryShield.Infrastructure.Storage;
using FactoryShield.Infrastructure.Time;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace FactoryShield.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Registers the Infrastructure layer services with the DI container.
    /// </summary>
    public static IServiceCollection AddFactoryShieldInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        // --- Database ---
        var connectionString = configuration.GetConnectionString("FactoryShieldDb")
            ?? "Host=localhost;Database=FactoryShieldDb;Username=postgres;Password=postgres";

        services.AddDbContext<FactoryShieldDbContext>(options =>
            options.UseNpgsql(connectionString, npg =>
            {
                npg.MigrationsAssembly(typeof(FactoryShieldDbContext).Assembly.GetName().Name);
                npg.EnableRetryOnFailure(maxRetryCount: 5);
            }));

        // --- Repositories / abstractions ---
        services.AddScoped<IIncidentRepository, IncidentRepository>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IAdminRepository, AdminRepository>();
        services.AddScoped<IQrRepository, QrRepository>();
        services.AddScoped<IReportRepository, ReportRepository>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        // --- Baseline data seeder (runs at startup from Program.cs after migrations) ---
        services.AddScoped<DatabaseSeeder>();

        // --- Application abstractions implemented here ---
        services.AddSingleton<IDateTime, SystemDateTime>();
        services.AddSingleton<ITokenIssuer, JwtTokenIssuer>();
        services.AddScoped<IIncidentReferenceGenerator, IncidentReferenceGenerator>();

        // --- Object storage (PRD §17 — Evidence). ---
        services.AddOptions<FileStorageOptions>()
            .Bind(configuration.GetSection(FileStorageOptions.SectionName))
            .ValidateOnStart();

        // *** THE CRITICAL FIX ***
        // Previously the DI container unconditionally built an AmazonS3Client
        // even when Storage:Provider was not "S3". On a local dev box with no
        // AWS credentials and no ServiceUrl, that client falls back to the
        // EC2 Instance Metadata Service probe, which throws
        //   AmazonServiceException: Unable to get IAM security credentials
        //   from EC2 Instance Metadata Service
        // on every PutObject call. The fix: pick the IFileStorageService
        // implementation from the configured provider. The S3 registration is
        // skipped entirely when the operator opts into "Local", so the AWS
        // SDK is never constructed on a workstation that has no AWS creds.
        var storageProvider = (configuration.GetSection(FileStorageOptions.SectionName)["Provider"]
            ?? "S3").Trim().ToLowerInvariant();

        if (string.Equals(storageProvider, "local", StringComparison.OrdinalIgnoreCase))
        {
            services.AddScoped<IFileStorageService, LocalFileStorageService>();
        }
        else
        {
            services.AddSingleton<Amazon.S3.IAmazonS3>(sp =>
            {
                var opts = sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<FileStorageOptions>>().Value;
                return S3FileStorageService.CreateClient(opts);
            });
            services.AddScoped<IFileStorageService, S3FileStorageService>();
        }

        // --- Notifications (PRD §14) ---
        // NOTE: InAppNotificationDeliveryService depends on SignalR's IHubContext
        // and is registered in the API composition root (FactoryShield.Api).
        // The Infrastructure layer only persists the delivery log.
        services.AddOptions<NotificationOptions>()
            .Bind(configuration.GetSection(NotificationOptions.SectionName));
        services.AddScoped<INotificationLog, NotificationLog>();
        services.AddScoped<ISlaEscalationNotifier, SlaEscalationNotifier>();

        // --- Background workers (PRD §17 — SLA, §14 — notifications) ---
        services.AddScoped<SlaMonitorWorker>();
        services.AddScoped<NotificationDeliveryWorker>();
        services.Configure<SlaOptions>(configuration.GetSection("Sla"));

        return services;
    }
}
