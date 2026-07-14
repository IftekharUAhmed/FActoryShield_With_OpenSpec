namespace FactoryShield.Application.Abstractions.Auth;

/// <summary>
/// Production-ready authentication settings (PRD §15.1).
///
/// The API supports two parallel auth strategies that are picked at boot:
///   * <see cref="Mode"/> = <c>Local</c>        — JWT issued by the API itself.
///   * <see cref="Mode"/> = <c>EnterpriseIdP</c> — JWT validated against the
///     enterprise OIDC issuer (Azure AD, Okta, Auth0, Keycloak, etc.). SAML is
///     wired through <see cref="Sustainsys.Saml2"/> at the API layer when
///     configured.
///
/// <see cref="DemoLoginEnabled"/> is bound to <c>Auth:DemoLogin:Enabled</c> but
/// is forced to <c>false</c> outside the Development environment — the
/// controller itself rejects demo-login requests with HTTP 403 in that case.
/// </summary>
public sealed class AuthOptions
{
    public const string SectionName = "Auth";

    public AuthMode Mode { get; set; } = AuthMode.Local;

    /// <summary>
    /// JWT validation/issuance parameters — used by both Local and
    /// EnterpriseIdP modes. When EnterpriseIdP is selected, <see cref="Issuer"/>
    /// and <see cref="Audience"/> should match the IdP configuration.
    /// </summary>
    public JwtSettings Jwt { get; set; } = new();

    public OidcSettings Oidc { get; set; } = new();

    public SamlSettings Saml { get; set; } = new();

    /// <summary>
    /// Demo-login toggle — overridden to <c>false</c> in non-Development
    /// environments at startup.
    /// </summary>
    public DemoLoginSettings DemoLogin { get; set; } = new();
}

public enum AuthMode
{
    /// <summary>API issues its own JWTs (Local auth or demo-login).</summary>
    Local = 0,
    /// <summary>JWT validated against an external OIDC issuer.</summary>
    EnterpriseIdP = 1
}

public sealed class JwtSettings
{
    public string Issuer { get; set; } = "FactoryShield";
    public string Audience { get; set; } = "FactoryShield.Clients";
    public string Secret { get; set; } = "dev-only-secret-please-rotate-32bytes!!";
    public int LifetimeHours { get; set; } = 8;
    public int ClockSkewSeconds { get; set; } = 30;
}

public sealed class OidcSettings
{
    public string? Authority { get; set; }
    public string? ClientId { get; set; }
    public string? ClientSecret { get; set; }
    public string? CallbackPath { get; set; } = "/signin-oidc";
    public bool RequireHttpsMetadata { get; set; } = true;
    /// <summary>
    /// Optional role claim mapping. Defaults to <c>roles</c> when omitted.
    /// </summary>
    public string RoleClaimType { get; set; } = "roles";
}

public sealed class SamlSettings
{
    public string? EntityId { get; set; }
    public string? IdpMetadataUrl { get; set; }
    public string? CallbackPath { get; set; } = "/Saml2";
    public string? Audience { get; set; }
}

public sealed class DemoLoginSettings
{
    /// <summary>Configuration toggle — flipped off outside Development by <c>Program.cs</c>.</summary>
    public bool Enabled { get; set; } = true;
}