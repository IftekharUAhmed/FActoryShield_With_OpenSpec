using FactoryShield.Application.Abstractions.Persistence;

namespace FactoryShield.Infrastructure.Time;

public sealed class SystemDateTime : IDateTime
{
    public DateTime UtcNow => DateTime.UtcNow;
}
