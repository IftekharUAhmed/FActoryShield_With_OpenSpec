using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FactoryShield.Application.Abstractions.Auth;
using FactoryShield.Application.Abstractions.Persistence;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FactoryShield.Infrastructure.Identity;

/// <summary>
/// JWT issuer used in Local / Demo auth mode. Reads configuration from
/// <see cref="AuthOptions.Jwt"/> (PRD §15.1). In EnterpriseIdP mode the API
/// does not issue JWTs; it only validates tokens minted by the external OIDC
/// provider, so this issuer is not registered in DI.
/// </summary>
public sealed class JwtTokenIssuer : ITokenIssuer
{
    private readonly JwtSettings _jwt;

    public JwtTokenIssuer(IOptions<AuthOptions> options)
    {
        _jwt = options.Value.Jwt ?? new JwtSettings();
    }

    public string IssueToken(
        Guid userId,
        string username,
        IEnumerable<string> roles,
        TimeSpan? lifetime = null)
    {
        var claims = BuildClaims(userId, username, roles);

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.Secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: DateTime.UtcNow.Add(lifetime ?? TimeSpan.FromHours(_jwt.LifetimeHours)),
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public IReadOnlyCollection<Claim> BuildClaims(Guid userId, string username, IEnumerable<string> roles)
    {
        var list = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(ClaimTypes.NameIdentifier, userId.ToString()),
            new(ClaimTypes.Name, username),
            new("username", username),
            new("user_id", userId.ToString())
        };

        foreach (var role in roles)
        {
            list.Add(new Claim(ClaimTypes.Role, role));
            list.Add(new Claim("role", role));
        }

        return list;
    }
}
