namespace FactoryShield.Application.Abstractions.Persistence;

/// <summary>
/// Clock abstraction used by handlers so tests can pin time deterministically.
/// </summary>
public interface IDateTime
{
    DateTime UtcNow { get; }
}
