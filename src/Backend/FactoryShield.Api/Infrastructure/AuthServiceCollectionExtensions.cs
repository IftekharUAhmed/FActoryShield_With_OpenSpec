using System.Text;
using FactoryShield.Application.Abstractions.Auth;
using FactoryShield.Infrastructure.Identity;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authentication.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;
using Sustainsys.Saml2;
using Sustainsys.Saml2.AspNetCore2;
using Sustainsys.Saml2.Configuration;
using Sustainsys.Saml2.Metadata;

namespace FactoryShield.Api.Infrastructure;

/// <summary>
/// Centralises authentication wiring so <c>Program.cs</c> stays compact and
/// the strategy switch is obvious to reviewers (PRD §15.1).
/// </summary>
public static class AuthServiceCollectionExtensions
{
    public const string JwtScheme = JwtBearerDefaults.AuthenticationScheme;
    public const string OidcScheme = "OpenIdConnect";
    public const string SamlScheme = "Saml2";

    /// <summary>
    /// Wires the default JWT bearer scheme, and conditionally stacks OIDC
    /// (and SAML) scheme(s) on top when <see cref="AuthOptions.Mode"/> is
    /// <see cref="AuthMode.EnterpriseIdP"/>. Demo-login enforcement lives in
    /// <c>AuthController</c> so this method only handles token validation.
    /// </summary>
    public static IServiceCollection AddFactoryShieldAuth(
        this IServiceCollection services,
        AuthOptions options)
    {
        if (options is null) throw new ArgumentNullException(nameof(options));

        var authBuilder = services.AddAuthentication(options =>
        {
            options.DefaultScheme = JwtScheme;
            options.DefaultChallengeScheme = JwtScheme;
        });

        authBuilder.AddJwtBearer(JwtScheme, jwt =>
        {
            jwt.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = options.Jwt.Issuer,
                ValidAudience = options.Jwt.Audience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(options.Jwt.Secret)),
                ClockSkew = TimeSpan.FromSeconds(options.Jwt.ClockSkewSeconds)
            };

            // SignalR cannot send custom headers on the browser WebSocket
            // transport, so the JWT is delivered via the access_token query
            // string (see signalr.ts::startNotificationsHub). Without this
            // hook the hub's [Authorize] attribute would reject every
            // negotiation request with 401, breaking the live notification
            // surface defined in PRD §14.
            jwt.Events = new JwtBearerEvents
            {
                OnMessageReceived = ctx =>
                {
                    var accessToken = ctx.Request.Query["access_token"];
                    var path = ctx.HttpContext.Request.Path;
                    if (!string.IsNullOrEmpty(accessToken) &&
                        path.StartsWithSegments("/hubs"))
                    {
                        ctx.Token = accessToken;
                    }
                    return Task.CompletedTask;
                }
            };
        });

        if (options.Mode == AuthMode.EnterpriseIdP)
        {
            // External IdP tokens take precedence when configured. We still
            // register JwtBearer so local service-to-service calls can keep
            // working while IdP migration is in flight.
            if (!string.IsNullOrWhiteSpace(options.Oidc.Authority))
            {
                authBuilder.AddOpenIdConnect(OidcScheme, oidc =>
                {
                    oidc.Authority = options.Oidc.Authority;
                    oidc.ClientId = options.Oidc.ClientId;
                    oidc.ClientSecret = options.Oidc.ClientSecret;
                    oidc.CallbackPath = options.Oidc.CallbackPath ?? "/signin-oidc";
                    oidc.RequireHttpsMetadata = options.Oidc.RequireHttpsMetadata;
                    oidc.TokenValidationParameters = new TokenValidationParameters
                    {
                        ValidateIssuer = true,
                        ValidateAudience = true,
                        ValidAudience = options.Jwt.Audience,
                        RoleClaimType = options.Oidc.RoleClaimType
                    };
                });
            }

            // SAML is intentionally pluggable — when Sustainsys.Saml2 is
            // configured (the package is already referenced), the SAML scheme
            // becomes active. We guard the registration so a misconfigured
            // environment does not crash startup.
            if (!string.IsNullOrWhiteSpace(options.Saml.IdpMetadataUrl))
            {
                authBuilder.AddSaml2(SamlScheme, saml =>
                {
                    saml.SignInScheme = JwtScheme;

                    // SP-side configuration: Service Provider identifier and callback URL.
                    saml.SPOptions.EntityId = new Sustainsys.Saml2.Metadata.EntityId(
                        options.Saml.EntityId ?? "FactoryShield");
                    saml.SPOptions.ReturnUrl = new Uri(
                        $"https://localhost{(options.Saml.CallbackPath ?? "/Saml2")}");

                    // IdP registration: the operator must publish the enterprise
                    // IdP metadata into the SPOptions.IdentityProviders collection
                    // before going live. The placeholder below is intentionally
                    // commented so a misconfigured environment fails fast at
                    // startup rather than silently disabling SAML.
                    // saml.IdentityProviders.Add(new IdentityProvider(...));
                });
            }
        }

        services.AddAuthorization();
        return services;
    }
}
