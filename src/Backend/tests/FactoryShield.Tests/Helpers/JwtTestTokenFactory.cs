using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FactoryShield.Domain.Enums;
using FactoryShield.Tests.Fixtures;
using Microsoft.IdentityModel.Tokens;

namespace FactoryShield.Tests.Helpers;

/// <summary>
/// Mints JWTs signed with the same secret/issuer/audience the test host trusts
/// (see <see cref="FactoryShieldWebAppFactory"/>), so API tests can authenticate
/// as a given user/role without going through the demo-login endpoint. Central to
/// exercising the SEC-1 RBAC risk area (see test-design-architecture.md) directly
/// at the endpoint level.
/// </summary>
public static class JwtTestTokenFactory
{
    public static string IssueToken(
        Guid userId,
        string username,
        IEnumerable<RoleName>? roles = null,
        TimeSpan? lifetime = null)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(ClaimTypes.NameIdentifier, userId.ToString()),
            new(ClaimTypes.Name, username),
            new("username", username),
            new("user_id", userId.ToString()),
        };

        foreach (var role in roles ?? [])
        {
            claims.Add(new Claim(ClaimTypes.Role, role.ToString()));
            claims.Add(new Claim("role", role.ToString()));
        }

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(FactoryShieldWebAppFactory.TestJwtSecret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: FactoryShieldWebAppFactory.TestJwtIssuer,
            audience: FactoryShieldWebAppFactory.TestJwtAudience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: DateTime.UtcNow.Add(lifetime ?? TimeSpan.FromHours(1)),
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
