using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FactoryShield.Application.Abstractions.Persistence;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FactoryShield.Infrastructure.Identity;

public sealed class JwtOptions
{
    public string Issuer { get; set; } = "FactoryShield";
    public string Audience { get; set; } = "FactoryShield.Clients";
    public string Secret { get; set; } = "dev-only-secret-please-rotate-32bytes!!";
    public int LifetimeHours { get; set; } = 8;
}

public sealed class JwtTokenIssuer : ITokenIssuer
{
    private readonly JwtOptions _options;

    public JwtTokenIssuer(IOptions<JwtOptions> options) => _options = options.Value;

    public string IssueToken(
        Guid userId,
        string username,
        IEnumerable<string> roles,
        TimeSpan? lifetime = null)
    {
        var claims = BuildClaims(userId, username, roles);

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.Secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: DateTime.UtcNow.Add(lifetime ?? TimeSpan.FromHours(_options.LifetimeHours)),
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
