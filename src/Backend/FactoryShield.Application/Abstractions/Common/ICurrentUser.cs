namespace FactoryShield.Application.Abstractions.Common;

/// <summary>
/// Resolves the current authenticated principal from the HTTP context.
/// Implementations live in the API layer where the request pipeline is available.
/// Application-layer handlers MUST NOT depend on ASP.NET types directly.
/// </summary>
public interface ICurrentUser
{
    Guid? UserId { get; }

    string? Username { get; }

    bool IsAuthenticated { get; }

    /// <summary>
    /// Persona / role names currently active for the request (e.g. Approver, Resolver).
    /// </summary>
    IReadOnlyCollection<string> Roles { get; }
}
