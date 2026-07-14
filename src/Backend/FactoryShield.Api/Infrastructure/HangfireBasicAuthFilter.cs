using Hangfire.Dashboard;

namespace FactoryShield.Api.Infrastructure;

/// <summary>
/// Trivial Basic-Auth filter for the Hangfire dashboard. Authentication is
/// driven by configuration keys <c>Hangfire:DashboardUser</c> and
/// <c>Hangfire:DashboardPassword</c>; production deployments MUST override
/// them through environment variables / secret store.
/// </summary>
public sealed class HangfireBasicAuthFilter : IDashboardAuthorizationFilter
{
    private readonly string _username;
    private readonly string _password;

    public HangfireBasicAuthFilter(string username, string password)
    {
        _username = username;
        _password = password;
    }

    public bool Authorize(DashboardContext context)
    {
        var http = context.GetHttpContext();
        var header = http.Request.Headers.Authorization.ToString();

        if (string.IsNullOrEmpty(header) || !header.StartsWith("Basic ", StringComparison.OrdinalIgnoreCase))
            Challenge(http);

        try
        {
            var encoded = header.Substring("Basic ".Length).Trim();
            var decoded = System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(encoded));
            var sep = decoded.IndexOf(':');
            if (sep <= 0) { Challenge(http); return false; }

            var user = decoded.Substring(0, sep);
            var pass = decoded.Substring(sep + 1);

            var ok = string.Equals(user, _username, StringComparison.Ordinal)
                  && string.Equals(pass, _password, StringComparison.Ordinal);

            if (!ok) Challenge(http);
            return ok;
        }
        catch (FormatException)
        {
            Challenge(http);
            return false;
        }
    }

    private static void Challenge(Microsoft.AspNetCore.Http.HttpContext http)
    {
        http.Response.Headers["WWW-Authenticate"] = "Basic realm=\"Hangfire\"";
    }
}
