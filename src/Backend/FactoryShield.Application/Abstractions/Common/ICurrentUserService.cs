namespace FactoryShield.Application.Abstractions.Common;

/// <summary>
/// Handlers use this strongly-typed accessor instead of touching HttpContext directly.
/// Implemented in the API layer by the current-request scope.
/// </summary>
public interface ICurrentUserService
{
    /// <summary>Authenticated user id, or null when the caller is anonymous.</summary>
    Guid? UserId { get; }

    string? Username { get; }

    bool IsAuthenticated { get; }

    IReadOnlyCollection<string> Roles { get; }
}
