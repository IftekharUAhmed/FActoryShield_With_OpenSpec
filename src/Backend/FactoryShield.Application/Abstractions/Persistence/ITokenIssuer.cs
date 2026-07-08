using System.Security.Claims;

namespace FactoryShield.Application.Abstractions.Persistence;

/// <summary>
/// Issues short-lived bearer tokens for the demo login flow.
/// Production replaces this with the enterprise IdP-issued token (PRD §15.1).
/// </summary>
public interface ITokenIssuer
{
    string IssueToken(
        Guid userId,
        string username,
        IEnumerable<string> roles,
        TimeSpan? lifetime = null);

    IReadOnlyCollection<Claim> BuildClaims(
        Guid userId,
        string username,
        IEnumerable<string> roles);
}
