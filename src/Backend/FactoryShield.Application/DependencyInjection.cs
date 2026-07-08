using System.Reflection;
using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;

namespace FactoryShield.Application;

public static class DependencyInjection
{
    /// <summary>
    /// Registers MediatR + FluentValidation pipeline behaviors. All handlers
    /// and validators live in this assembly so the wiring stays in one place.
    /// </summary>
    public static IServiceCollection AddFactoryShieldApplication(this IServiceCollection services)
    {
        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssembly(Assembly.GetExecutingAssembly());
            // Pipeline behaviors can be registered here in later phases.
        });

        services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());

        return services;
    }
}
