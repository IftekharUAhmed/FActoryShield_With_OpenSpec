using FactoryShield.Application.Abstractions.Common;
using System.Security.Claims;

namespace FactoryShield.Api.Extensions;

/// <summary>
/// API-layer implementation of <see cref="ICurrentUserService"/> that pulls the
/// authenticated principal off the current HTTP request. If the request is
/// anonymous (e.g. demo-login itself) it returns nulls.
/// </summary>
public sealed class HttpContextCurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _http;

    public HttpContextCurrentUserService(IHttpContextAccessor http) => _http = http;

    public Guid? UserId
    {
        get
        {
            var user = _http.HttpContext?.User;
            if (user?.Identity?.IsAuthenticated != true) return null;

            var raw = user.FindFirstValue("user_id")
                      ?? user.FindFirstValue(ClaimTypes.NameIdentifier);
            return Guid.TryParse(raw, out var id) ? id : null;
        }
    }

    public string? Username =>
        _http.HttpContext?.User?.Identity?.IsAuthenticated == true
            ? _http.HttpContext.User.Identity!.Name
            : null;

    public bool IsAuthenticated => _http.HttpContext?.User?.Identity?.IsAuthenticated == true;

    public IReadOnlyCollection<string> Roles
    {
        get
        {
            var user = _http.HttpContext?.User;
            if (user is null) return Array.Empty<string>();

            return user.FindAll(ClaimTypes.Role).Select(c => c.Value).Distinct().ToArray();
        }
    }
}
