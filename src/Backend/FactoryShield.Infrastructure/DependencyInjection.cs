using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Abstractions.Qr;
using FactoryShield.Application.Abstractions.Reports;
using FactoryShield.Infrastructure.Identity;
using FactoryShield.Infrastructure.Persistence;
using FactoryShield.Infrastructure.Repositories;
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

        // --- Application abstractions implemented here ---
        services.AddSingleton<IDateTime, SystemDateTime>();
        services.AddSingleton<ITokenIssuer, JwtTokenIssuer>();
        services.AddScoped<IIncidentReferenceGenerator, IncidentReferenceGenerator>();

        return services;
    }
}
